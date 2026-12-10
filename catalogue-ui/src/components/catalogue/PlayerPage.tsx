import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { FullScreenView } from '@/components/catalogue/FullScreenView';
import { VideoPlayer } from '@/components/catalogue/VideoPlayer';
import type { PlayerTarget } from '@/types';

const HEADER_HEIGHT = 64;

type PlayerPageProps = {
  target: PlayerTarget;
  onBack: () => void;
  onEnded?: () => void;
};

/** The player as a full-screen page, for phones, tablets and TV boxes. */
export function PlayerPage({ target, onBack, onEnded }: PlayerPageProps) {
  return (
    <FullScreenView
      label={`Playing ${target.title}`}
      background="#000"
      onBack={onBack}
      header={
        <>
          <Typography variant="h6" component="h2" fontWeight={700} noWrap>
            {target.title}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {target.subtitle}
          </Typography>
        </>
      }
    >
      <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        {/* Room for the Back button and the title above the video. */}
        <Box sx={{ height: HEADER_HEIGHT, flexShrink: 0 }} />
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {target.url ? (
            <Box
              sx={{
                width: `min(100%, calc((100vh - ${HEADER_HEIGHT}px) * 16 / 9))`,
              }}
            >
              <VideoPlayer
                key={`${target.mediaId ?? ''}:${target.url}`}
                src={target.url}
                subtitles={target.subtitles}
                mediaId={target.mediaId}
                seriesId={target.seriesId}
                playbackUser={target.playbackUser}
                playbackKind={target.playbackKind}
                onEnded={onEnded}
                lowMemory
              />
            </Box>
          ) : null}
        </Box>
      </Box>
    </FullScreenView>
  );
}
