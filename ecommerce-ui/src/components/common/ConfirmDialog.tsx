import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle
} from '@mui/material';

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  confirming,
  onCancel,
  onConfirm
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  confirming?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      PaperProps={{
        sx: {
          animation: 'scaleIn 180ms cubic-bezier(0.2, 0, 0, 1) both',
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' }
        }
      }}
    >
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText>{description}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>Keep</Button>
        <Button color="error" variant="contained" disabled={confirming} onClick={onConfirm}>
          {confirming ? 'Working...' : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
