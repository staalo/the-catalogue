import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import {
  MediaBackdrop,
  MediaDetailsBody,
  type MediaDetailsActions,
} from '@/components/catalogue/MediaDetailsContent';
import type { Media } from '@/types';

const BACKGROUND = '#17191e';

type MediaDetailsDialogProps = MediaDetailsActions & {
  item: Media | null;
  onClose: () => void;
};

export function MediaDetailsDialog({ item, onClose, ...actions }: MediaDetailsDialogProps) {
  const isSeries = item?.type === 'tv';

  return (
    <Dialog
      open={Boolean(item)}
      onClose={onClose}
      maxWidth={isSeries ? 'md' : 'sm'}
      fullWidth
      slotProps={{
        paper: {
          sx: { background: BACKGROUND, color: 'white', overflow: 'hidden' },
        },
      }}
    >
      <MediaBackdrop item={item} height={250} background={BACKGROUND} />
      <DialogContent sx={{ pt: 0 }}>
        <MediaDetailsBody item={item} {...actions} />
      </DialogContent>
    </Dialog>
  );
}
