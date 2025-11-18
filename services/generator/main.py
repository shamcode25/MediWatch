from __future__ import annotations

import json
import logging
import os
import random
import sys
import time
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Dict, List

import psycopg2
from confluent_kafka import Producer
from faker import Faker

logging.basicConfig(level=logging.INFO, format="[generator] %(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)
faker = Faker()

DEFAULT_WARDS = [
    {"ward_id": "ICU", "name": "Intensive Care Unit", "capacity": 20},
    {"ward_id": "ER", "name": "Emergency", "capacity": 15},
    {"ward_id": "WARD_A", "name": "Ward A", "capacity": 25},
    {"ward_id": "WARD_B", "name": "Ward B", "capacity": 25},
]

RISK_GROUPS = ["LOW", "MEDIUM", "HIGH"]


@dataclass
class PatientBaseline:
    patient_id: str
    ward_id: str
    bed_id: str
    risk_group: str
    heart_rate: float
    spo2: float
    resp_rate: float
    systolic_bp: float
    diastolic_bp: float
    temperature: float
    deterioration_until: datetime | None = None
    deterioration_type: str | None = None
    last_event: datetime = field(default_factory=lambda: datetime.now(timezone.utc))

    def maybe_trigger_deterioration(self) -> None:
        now = datetime.now(timezone.utc)
        if self.deterioration_until and now < self.deterioration_until:
            return
        if random.random() < 0.02:  # 2% chance to initiate event
            duration = random.randint(2, 5)  # minutes
            self.deterioration_until = now + timedelta(minutes=duration)
            self.deterioration_type = random.choice(["hypoxia", "tachycardia", "sepsis"])
            logger.info("Patient %s entering %s event for %s min", self.patient_id, self.deterioration_type, duration)
        else:
            self.deterioration_until = None
            self.deterioration_type = None

    def generate_vitals(self) -> Dict[str, float]:
        self.maybe_trigger_deterioration()
        hr = random.gauss(self.heart_rate, 4)
        spo2 = random.gauss(self.spo2, 1.2)
        rr = random.gauss(self.resp_rate, 2)
        sbp = random.gauss(self.systolic_bp, 6)
        dbp = random.gauss(self.diastolic_bp, 4)
        temp = random.gauss(self.temperature, 0.1)

        if self.deterioration_type == "hypoxia":
            spo2 -= random.uniform(5, 12)
            rr += random.uniform(3, 6)
        elif self.deterioration_type == "tachycardia":
            hr += random.uniform(25, 45)
            sbp -= random.uniform(5, 15)
        elif self.deterioration_type == "sepsis":
            temp += random.uniform(0.8, 1.5)
            rr += random.uniform(4, 8)
            hr += random.uniform(15, 30)

        return {
            "heart_rate": max(35, hr),
            "spo2": max(70.0, min(100.0, spo2)),
            "resp_rate": max(6, rr),
            "systolic_bp": max(70, sbp),
            "diastolic_bp": max(40, dbp),
            "temperature": temp,
        }


def get_env(name: str, default: str) -> str:
    value = os.getenv(name, default)
    if not value:
        return default
    return value


def open_postgres(dsn: str):
    conn = psycopg2.connect(dsn)
    conn.autocommit = True
    return conn


def seed_wards(cur) -> None:
    cur.execute("SELECT COUNT(*) FROM wards")
    (count,) = cur.fetchone()
    if count:
        logger.info("Wards already seeded (%s rows)", count)
        return
    for ward in DEFAULT_WARDS:
        cur.execute(
            "INSERT INTO wards (ward_id, name, capacity) VALUES (%s, %s, %s)",
            (ward["ward_id"], ward["name"], ward["capacity"]),
        )
    logger.info("Seeded %d wards", len(DEFAULT_WARDS))


def seed_patients(cur, target_count: int) -> None:
    cur.execute("SELECT COUNT(*) FROM patients")
    (count,) = cur.fetchone()
    if count >= target_count:
        logger.info("Patients already seeded (%s >= %s)", count, target_count)
        return
    logger.info("Seeding %s patients (currently %s)", target_count, count)
    cur.execute("SELECT ward_id, capacity FROM wards")
    wards = cur.fetchall()
    ward_cycle: List[str] = []
    for ward_id, capacity in wards:
        ward_cycle.extend([ward_id] * capacity)
    random.shuffle(ward_cycle)
    for idx in range(target_count - count):
        ward_id = ward_cycle[idx % len(ward_cycle)] if ward_cycle else random.choice(DEFAULT_WARDS)["ward_id"]
        patient_id = f"P-{1000 + count + idx}"
        full_name = faker.name()
        age = random.randint(22, 90)
        sex = random.choice(["M", "F"])
        diagnosis = random.choice(
            [
                "Sepsis",
                "Pneumonia",
                "COPD",
                "Post-op Recovery",
                "Heart Failure",
                "COVID-19",
            ]
        )
        risk_group = random.choice(RISK_GROUPS)
        bed_id = f"{ward_id}-{random.randint(1, 40)}"
        cur.execute(
            """
            INSERT INTO patients (patient_id, full_name, age, sex, primary_diagnosis, risk_group, ward_id, bed_id)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s)
            """,
            (patient_id, full_name, age, sex, diagnosis, risk_group, ward_id, bed_id),
        )
    logger.info("Patients seeded")


def load_patient_baselines(cur) -> Dict[str, PatientBaseline]:
    cur.execute(
        "SELECT patient_id, ward_id, bed_id, risk_group FROM patients ORDER BY patient_id"
    )
    baselines: Dict[str, PatientBaseline] = {}
    for patient_id, ward_id, bed_id, risk_group in cur.fetchall():
        baselines[patient_id] = PatientBaseline(
            patient_id=patient_id,
            ward_id=ward_id,
            bed_id=bed_id,
            risk_group=risk_group or "LOW",
            heart_rate=random.uniform(70, 90),
            spo2=random.uniform(94, 99),
            resp_rate=random.uniform(15, 20),
            systolic_bp=random.uniform(110, 130),
            diastolic_bp=random.uniform(65, 85),
            temperature=random.uniform(36.5, 37.2),
        )
    logger.info("Loaded %s patient baselines", len(baselines))
    return baselines


def build_producer(bootstrap_servers: str) -> Producer:
    producer = Producer({"bootstrap.servers": bootstrap_servers})
    return producer


def delivery_report(err, msg):  # pragma: no cover
    if err is not None:
        logger.error("Delivery failed for %s: %s", msg.key(), err)


def run_loop(producer: Producer, baselines: Dict[str, PatientBaseline], topic: str, rate_per_sec: float) -> None:
    min_sleep = 1.0 / max(rate_per_sec, 1)
    logger.info("Starting vitals publish loop on topic %s (rate %.2f/sec)", topic, rate_per_sec)
    keys = list(baselines.keys())
    idx = 0
    while True:
        patient = baselines[keys[idx % len(keys)]]
        idx += 1
        vitals = patient.generate_vitals()
        payload = {
            "reading_id": faker.uuid4(),
            "patient_id": patient.patient_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "ward_id": patient.ward_id,
            "bed_id": patient.bed_id,
            **{k: round(v, 2) if isinstance(v, float) else int(v) for k, v in vitals.items()},
        }
        producer.produce(topic, json.dumps(payload).encode("utf-8"), key=patient.patient_id, callback=delivery_report)
        producer.poll(0)
        time.sleep(min_sleep)


def main() -> int:
    postgres_dsn = get_env("POSTGRES_DSN", "postgresql://mediwatch:mediwatch@postgres:5432/mediwatch")
    kafka_bootstrap = get_env("KAFKA_BOOTSTRAP_SERVERS", "kafka:9092")
    topic = get_env("KAFKA_VITALS_TOPIC", "vitals_raw")
    rate = float(get_env("GENERATOR_RATE_PER_SEC", "5"))
    target_patients = int(get_env("GENERATOR_PATIENT_COUNT", "30"))

    logger.info("Connecting to Postgres %s", postgres_dsn)
    conn = open_postgres(postgres_dsn)
    cur = conn.cursor()
    seed_wards(cur)
    seed_patients(cur, target_patients)
    baselines = load_patient_baselines(cur)
    cur.close()
    conn.close()

    producer = build_producer(kafka_bootstrap)
    try:
        run_loop(producer, baselines, topic, rate)
    except KeyboardInterrupt:
        logger.info("Generator interrupted, flushing producer…")
        producer.flush()
    return 0


if __name__ == "__main__":
    sys.exit(main())
