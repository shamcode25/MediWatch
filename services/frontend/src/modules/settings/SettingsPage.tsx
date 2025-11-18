import { useEffect, useState } from 'react';
import { Box, Button, Card, CardContent, FormControlLabel, MenuItem, Stack, Switch, TextField, Typography } from '@mui/material';
import { fetchSettings, updateSettings } from '../../api/settingsApi';
import type { AppSettings } from '../../types/settings';
import { useAppStore } from '../../store/useAppStore';

export const SettingsPage = () => {
  const [settings, setSettingsState] = useState<AppSettings | null>(null);
  const { setSettings } = useAppStore();

  useEffect(() => {
    fetchSettings().then((data) => {
      setSettingsState(data);
      setSettings(data);
    });
  }, []);

  const handleChange = (field: keyof AppSettings, value: AppSettings[typeof field]) => {
    if (!settings) return;
    const updated = { ...settings, [field]: value };
    setSettingsState(updated);
  };

  const handleSave = async () => {
    if (!settings) return;
    const newSettings = await updateSettings(settings);
    setSettingsState(newSettings);
    setSettings(newSettings);
  };

  if (!settings) {
    return null;
  }

  return (
    <Card>
      <CardContent>
        <Stack spacing={3}>
          <Typography variant="h5">Global Settings</Typography>
          <FormControlLabel
            control={<Switch checked={settings.realtime_enabled} onChange={(_, checked) => handleChange('realtime_enabled', checked)} />}
            label="Enable real-time updates by default"
          />
          <FormControlLabel
            control={<Switch checked={settings.critical_alert_sound} onChange={(_, checked) => handleChange('critical_alert_sound', checked)} />}
            label="Play sound for critical alerts"
          />
          <Box>
            <Typography variant="caption">Theme</Typography>
            <TextField
              select
              fullWidth
              size="small"
              value={settings.theme}
              onChange={(e) => handleChange('theme', e.target.value as AppSettings['theme'])}
            >
              <MenuItem value="light">Light</MenuItem>
              <MenuItem value="dark">Dark</MenuItem>
            </TextField>
          </Box>
          <Box>
            <Typography variant="caption">Default Ward</Typography>
            <TextField fullWidth size="small" value={settings.default_ward} onChange={(e) => handleChange('default_ward', e.target.value)} />
          </Box>
          <Box>
            <Typography variant="caption">Default Time Range</Typography>
            <TextField fullWidth size="small" value={settings.default_time_range} onChange={(e) => handleChange('default_time_range', e.target.value)} />
          </Box>
          <Button variant="contained" onClick={handleSave} sx={{ alignSelf: 'flex-start' }}>
            Save Changes
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
};
