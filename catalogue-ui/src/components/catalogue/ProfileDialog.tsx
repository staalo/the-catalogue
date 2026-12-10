import Close from '@mui/icons-material/Close';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import IconButton from '@mui/material/IconButton';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { parseLayoutPreference, type LayoutPreference } from '@/lib/layoutMode';

type ProfileDialogProps = {
  open: boolean;
  email: string;
  userName: string;
  layoutPreference: LayoutPreference;
  /** What the automatic layout picks on this device. */
  detectedFullScreen: boolean;
  onLayoutPreferenceChange: (preference: LayoutPreference) => void;
  onClose: () => void;
};

export function ProfileDialog({
  open,
  email,
  userName,
  layoutPreference,
  detectedFullScreen,
  onLayoutPreferenceChange,
  onClose,
}: ProfileDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            background: '#181a1f',
            color: 'white',
            p: 1,
            width: 440,
            maxWidth: '100%',
          },
        },
      }}
    >
      <DialogContent>
        <Stack spacing={2.5}>
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
            <Box>
              <Typography variant="h5" fontWeight={700}>
                Your profile
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                Account details for this library.
              </Typography>
            </Box>
            <IconButton onClick={onClose} aria-label="close">
              <Close />
            </IconButton>
          </Stack>
          <TextField
            disabled
            label="Email"
            value={email}
            fullWidth
            slotProps={{ input: { readOnly: true } }}
          />
          <TextField
            disabled
            label="Username"
            value={userName}
            fullWidth
            slotProps={{ input: { readOnly: true } }}
          />
          <FormControl>
            <FormLabel id="layout-preference-label">Open titles and the player</FormLabel>
            <RadioGroup
              aria-labelledby="layout-preference-label"
              value={layoutPreference}
              onChange={(event) =>
                onLayoutPreferenceChange(parseLayoutPreference(event.target.value))
              }
            >
              <FormControlLabel
                value="auto"
                control={<Radio />}
                label={`Automatically (${detectedFullScreen ? 'full screen' : 'in dialogs'} on this device)`}
              />
              <FormControlLabel value="fullscreen" control={<Radio />} label="Full screen" />
              <FormControlLabel value="dialogs" control={<Radio />} label="In dialogs" />
            </RadioGroup>
            <FormHelperText sx={{ mx: 0 }}>Saved on this device only.</FormHelperText>
          </FormControl>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
