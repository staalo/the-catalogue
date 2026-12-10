import Box from '@mui/material/Box';
import { FullScreenView } from '@/components/catalogue/FullScreenView';
import {
  MediaBackdrop,
  MediaDetailsBody,
  type MediaDetailsActions,
} from '@/components/catalogue/MediaDetailsContent';
import type { Media } from '@/types';

const BACKGROUND = '#17191e';

type MediaDetailsPageProps = MediaDetailsActions & {
  item: Media;
  /** The player is open on top of these details. */
  covered?: boolean;
  onBack: () => void;
};

/** A title's details as a full-screen page, for phones, tablets and TV boxes. */
export function MediaDetailsPage({ item, covered, onBack, ...actions }: MediaDetailsPageProps) {
  return (
    <FullScreenView
      label={`${item.title} details`}
      covered={covered}
      background={BACKGROUND}
      onBack={onBack}
    >
      <MediaBackdrop
        item={item}
        height="min(45vh, 360px)"
        background={BACKGROUND}
      />
      <Box
        sx={{
          px: { xs: 2, sm: 4, md: 8 },
          pb: 6,
          mt: -6,
          position: 'relative',
          maxWidth: 1100,
        }}
      >
        <MediaDetailsBody item={item} {...actions} />
      </Box>
    </FullScreenView>
  );
}
