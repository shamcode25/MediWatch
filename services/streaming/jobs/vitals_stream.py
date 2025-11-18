from __future__ import annotations

import json
import os
from datetime import datetime, timezone

from urllib.parse import urlparse

import psycopg
from pyspark.sql import DataFrame, SparkSession, functions as F, types as T


def build_spark(app_name: str = "MediWatchVitals") -> SparkSession:
    return (
        SparkSession.builder.appName(app_name)
        .config("spark.sql.session.timeZone", "UTC")
        .config("spark.jars.packages", "org.postgresql:postgresql:42.7.2")
        .getOrCreate()
    )


def news2_score(df: DataFrame) -> DataFrame:
    def score_udf(payload: dict) -> dict:
        hr = payload["heart_rate"]
        spo2 = payload["spo2"]
        rr = payload["resp_rate"]
        sbp = payload["systolic_bp"]
        temp = payload["temperature"]
        score = 0
        if hr < 40 or hr > 130:
            score += 3
        elif 110 <= hr <= 130:
            score += 2
        elif 100 <= hr < 110:
            score += 1
        if spo2 < 85:
            score += 3
        elif 85 <= spo2 < 90:
            score += 2
        elif 90 <= spo2 < 93:
            score += 1
        if rr < 8 or rr > 30:
            score += 3
        elif 25 <= rr <= 30:
            score += 2
        elif 21 <= rr < 25:
            score += 1
        if sbp < 90 or sbp > 200:
            score += 3
        elif 90 <= sbp < 100 or 180 <= sbp <= 200:
            score += 2
        elif 100 <= sbp < 110:
            score += 1
        if temp < 35.0 or temp > 39.0:
            score += 2
        elif 38.0 <= temp <= 39.0:
            score += 1
        if score >= 7:
            tier = "CRITICAL"
        elif score >= 5:
            tier = "HIGH"
        elif score >= 3:
            tier = "MEDIUM"
        else:
            tier = "LOW"
        payload.update({"ews": float(score), "risk_tier": tier})
        return payload

    schema = T.StructType(
        df.schema.fields
        + [
            T.StructField("ews", T.DoubleType()),
            T.StructField("risk_tier", T.StringType()),
        ]
    )
    score = F.udf(lambda row: score_udf(row.asDict()), schema)
    return df.withColumn("scored", score(F.struct(df.columns))).select("scored.*")


def parse_vitals(df: DataFrame) -> DataFrame:
    payload_schema = T.StructType(
        [
            T.StructField("reading_id", T.StringType()),
            T.StructField("patient_id", T.StringType()),
            T.StructField("timestamp", T.StringType()),
            T.StructField("ward_id", T.StringType()),
            T.StructField("bed_id", T.StringType()),
            T.StructField("heart_rate", T.DoubleType()),
            T.StructField("spo2", T.DoubleType()),
            T.StructField("resp_rate", T.DoubleType()),
            T.StructField("systolic_bp", T.DoubleType()),
            T.StructField("diastolic_bp", T.DoubleType()),
            T.StructField("temperature", T.DoubleType()),
        ]
    )
    return df.select(F.from_json(F.col("value").cast("string"), payload_schema).alias("data")).select("data.*")


def build_dsn(jdbc_url: str, user: str, password: str) -> str:
    if jdbc_url.startswith("jdbc:"):
        jdbc_url = jdbc_url[5:]
    parsed = urlparse(jdbc_url)
    host = parsed.hostname or "postgres"
    port = parsed.port or 5432
    db = parsed.path.lstrip("/") or "mediwatch"
    return f"postgresql://{user}:{password}@{host}:{port}/{db}"


def write_to_postgres(batch_df: DataFrame, batch_id: int, jdbc_url: str, props: dict, dsn: str) -> None:
    if batch_df.rdd.isEmpty():
        return
    latest_df = batch_df.orderBy(F.col("timestamp").desc())
    latest_df.createOrReplaceTempView("vitals_batch")
    latest = batch_df.sparkSession.sql(
        """
        SELECT patient_id, first(timestamp) as timestamp,
               first(heart_rate) as heart_rate,
               first(spo2) as spo2,
               first(resp_rate) as resp_rate,
               first(systolic_bp) as systolic_bp,
               first(diastolic_bp) as diastolic_bp,
               first(temperature) as temperature,
               first(ews) as ews,
               first(risk_tier) as risk_tier
        FROM vitals_batch
        GROUP BY patient_id
        """
    )
    latest_rows = [
        (
            row.patient_id,
            row.timestamp,
            row.heart_rate,
            row.spo2,
            row.resp_rate,
            row.systolic_bp,
            row.diastolic_bp,
            row.temperature,
            row.ews,
            row.risk_tier,
        )
        for row in latest.collect()
    ]
    if latest_rows:
        with psycopg.connect(dsn, autocommit=True) as conn:
            with conn.cursor() as cur:
                cur.executemany(
                    """
                    INSERT INTO vitals_latest (
                        patient_id, timestamp, heart_rate, spo2, resp_rate,
                        systolic_bp, diastolic_bp, temperature, ews, risk_tier
                    )
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                    ON CONFLICT (patient_id) DO UPDATE SET
                        timestamp = EXCLUDED.timestamp,
                        heart_rate = EXCLUDED.heart_rate,
                        spo2 = EXCLUDED.spo2,
                        resp_rate = EXCLUDED.resp_rate,
                        systolic_bp = EXCLUDED.systolic_bp,
                        diastolic_bp = EXCLUDED.diastolic_bp,
                        temperature = EXCLUDED.temperature,
                        ews = EXCLUDED.ews,
                        risk_tier = EXCLUDED.risk_tier
                    """,
                    latest_rows,
                )
    history = batch_df.select(
        "patient_id",
        "timestamp",
        "heart_rate",
        "spo2",
        "resp_rate",
        "systolic_bp",
        "diastolic_bp",
        "temperature",
        "ews",
        "risk_tier",
    )
    history.write.jdbc(jdbc_url, "patient_vitals", mode="append", properties=props)
    alerts = batch_df.filter(F.col("ews") >= 6)
    if not alerts.rdd.isEmpty():
        alerts_payload = alerts.select(
            "patient_id",
            "timestamp",
            "ward_id",
            "bed_id",
            "ews",
            "risk_tier",
            F.when(F.col("ews") >= 7, F.lit("CRITICAL_EWS"))
            .when(F.col("ews") >= 5, F.lit("HIGH_EWS"))
            .otherwise(F.lit("MEDIUM_EWS"))
            .alias("alert_type"),
            F.lit("EWS threshold exceeded").alias("message"),
            F.lit("OPEN").alias("status"),
        )
        alerts_payload.write.jdbc(jdbc_url, "alerts", mode="append", properties=props)


def main() -> None:
    kafka_bootstrap = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "kafka:9092")
    kafka_topic = os.getenv("KAFKA_VITALS_TOPIC", "vitals_raw")
    jdbc_url = os.getenv("POSTGRES_JDBC_URL", "jdbc:postgresql://postgres:5432/mediwatch")
    jdbc_user = os.getenv("POSTGRES_USER", "mediwatch")
    jdbc_password = os.getenv("POSTGRES_PASSWORD", "mediwatch")
    checkpoint_dir = os.getenv("SPARK_CHECKPOINT_DIR", "/opt/spark/checkpoints/vitals")

    spark = build_spark()
    raw_stream = (
        spark.readStream.format("kafka")
        .option("kafka.bootstrap.servers", kafka_bootstrap)
        .option("subscribe", kafka_topic)
        .option("startingOffsets", "earliest")
        .load()
    )
    parsed = parse_vitals(raw_stream)
    scored = news2_score(parsed).withColumn("timestamp", F.to_timestamp("timestamp"))

    props = {"user": jdbc_user, "password": jdbc_password, "driver": "org.postgresql.Driver"}
    dsn = build_dsn(jdbc_url, jdbc_user, jdbc_password)

    query = (
        scored.writeStream.outputMode("append")
        .option("checkpointLocation", checkpoint_dir)
        .foreachBatch(lambda df, bid: write_to_postgres(df, bid, jdbc_url, props, dsn))
        .start()
    )
    query.awaitTermination()


if __name__ == "__main__":
    main()
