import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { MovieExtra } from '@/components/catalogue/MovieExtra';
import { MoviePlayButton } from '@/components/catalogue/MoviePlayButton';
import { WatchProgress } from '@/components/catalogue/WatchProgress';
import { SeriesDetails } from '@/components/catalogue/SeriesDetails';
import type { SeriesPlayback } from '@/lib/seriesListing';
import type { Extra, Media, TvContentNode } from '@/types';

export type MediaDetailsActions = {
  seriesStatus?: 'loading' | 'error' | 'ready';
  seriesNodes?: TvContentNode[];
  onPlay: (item: Media) => void;
  onPlayExtra: (item: Media, extra: Extra) => void;
  onPlaySeries?: (playback: SeriesPlayback) => void;
};

/** The backdrop image at the top of a title's details, fading into the background below. */
export function MediaBackdrop({
  item,
  height,
  background,
}: {
  item: Media | null;
  height: number | string;
  background: string;
}) {
  return (
    <Box
      sx={{
        height,
        flexShrink: 0,
        backgroundImage: item
          ? `linear-gradient(0deg, ${background}, transparent), url(${item.backdrop || item.image})`
          : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    />
  );
}

/** A title's description and what can be played: the movie and its extras, or the series episodes. */
export function MediaDetailsBody({
  item,
  seriesStatus = 'loading',
  seriesNodes = [],
  onPlay,
  onPlayExtra,
  onPlaySeries,
}: MediaDetailsActions & { item: Media | null }) {
  const isSeries = item?.type === 'tv';

  return (
    <Stack spacing={1.5}>
      <Typography variant="h4" fontWeight={800}>
        {item?.title}
      </Typography>
      <Typography color="text.secondary">
        {[item?.year, item?.meta].filter(Boolean).join('  ·  ')}
      </Typography>
      {item?.genres.length ? (
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {item.genres.map((genre) => (
            <Chip key={genre.id} label={genre.name} size="small" />
          ))}
        </Stack>
      ) : null}
      <Typography color="rgba(255,255,255,.75)" lineHeight={1.6}>
        {item?.description}
      </Typography>
      {isSeries && item ? (
        <SeriesDetails
          seriesId={item.id}
          seriesTitle={item.title}
          status={seriesStatus}
          nodes={seriesNodes}
          onPlay={(playback) => onPlaySeries?.(playback)}
        />
      ) : (
        <>
          {item ? (
            <WatchProgress
              movieId={item.id}
              runtimeMinutes={item.runtimeMinutes}
              fallback={item.progress}
            />
          ) : null}
          <MoviePlayButton item={item} onPlay={onPlay} />
          {item?.extras?.length ? (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
                Extras
              </Typography>
              <Stack spacing={1}>
                {item.extras.map((extra) => (
                  <MovieExtra
                    key={extra.id}
                    extra={extra}
                    onPlay={() => onPlayExtra(item, extra)}
                  />
                ))}
              </Stack>
            </Box>
          ) : null}
        </>
      )}
    </Stack>
  );
}
