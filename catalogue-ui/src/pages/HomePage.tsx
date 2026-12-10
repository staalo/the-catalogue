import { useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { CreditsDialog } from '@/components/catalogue/CreditsDialog';
import { Hero } from '@/components/catalogue/Hero';
import { LoginDialog } from '@/components/catalogue/LoginDialog';
import { ProfileDialog } from '@/components/catalogue/ProfileDialog';
import { RegisterDialog } from '@/components/catalogue/RegisterDialog';
import { MediaDetailsDialog } from '@/components/catalogue/MediaDetailsDialog';
import { MediaDetailsPage } from '@/components/catalogue/MediaDetailsPage';
import { PlayerDialog } from '@/components/catalogue/PlayerDialog';
import { PlayerPage } from '@/components/catalogue/PlayerPage';
import { Rail } from '@/components/catalogue/Rail';
import { SignInPrompt } from '@/components/catalogue/SignInPrompt';
import { AppHeader } from '@/components/layout/AppHeader';
import { useLogout } from '@/hooks/useAuth';
import { useCatalogue } from '@/hooks/useCatalogue';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useLayoutMode } from '@/hooks/useLayoutMode';
import { useViewHistory } from '@/hooks/useViewHistory';
import { usePlaybackProgress } from '@/hooks/usePlaybackProgress';
import { useSeriesDetail } from '@/hooks/useSeriesDetail';
import { waitForPlaybackProgressUpdates } from '@/api/playback';
import { isContinueWatching } from '@/lib/continueWatching';
import { genreRailsFor } from '@/lib/genreRails';
import { nextEpisodePlayback, type SeriesPlayback } from '@/lib/seriesListing';
import type { Extra, Media, MediaType, PlayerTarget } from '@/types';

/** A full-screen view, as stored in a browser history entry. */
type OpenView = { userName: string | undefined } & (
  | { kind: 'details'; item: Media }
  | { kind: 'player'; target: PlayerTarget }
);

export function HomePage() {
  const [tab, setTab] = useState<MediaType>('movie');
  const [selected, setSelected] = useState<Media | null>(null);
  const [player, setPlayer] = useState<PlayerTarget | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [search, setSearch] = useState('');

  const { data: user, displayUser, authPending } = useCurrentUser();
  const shownUser = displayUser ?? user ?? undefined;
  const playbackProgress = usePlaybackProgress(user?.userName);
  const logout = useLogout();
  const authenticated = Boolean(shownUser?.email || shownUser?.userName);
  const sessionKnown = Boolean(user?.email || user?.userName);
  const signedOut = !authPending && !authenticated;
  const layout = useLayoutMode();
  const fullScreen = layout.fullScreen;

  useEffect(() => {
    setPlayer(null);
    setSelected(null);
  }, [user?.userName]);

  const { data, totalResults, featured, isLoading, isError, error } = useCatalogue(
    tab,
    search,
    user?.userName,
  );
  const detailSeriesId =
    selected?.type === 'tv' ? selected.id : player?.seriesId ?? null;
  const seriesDetail = useSeriesDetail(detailSeriesId, user?.userName);
  const catalogueLoading = isLoading || !playbackProgress.isHydrated;
  const seriesReady =
    selected?.type === 'tv' && seriesDetail.data?.id === selected.id
      ? seriesDetail.data
      : null;

  const continueWatching = useMemo(
    () =>
      data.filter((item) =>
        item.type === 'tv' ? Boolean(item.continueSeries) : isContinueWatching(item.progress),
      ),
    [data],
  );

  const genreRails = useMemo(() => genreRailsFor(data), [data]);

  // Full-screen views stack: the player opens over the details, and Back returns to them.
  // Dialogs replace each other instead, so the details close when playback starts.
  const openViews = useMemo(() => {
    const userName = user?.userName;
    const views: OpenView[] = [];
    if (fullScreen && selected) {
      views.push({ kind: 'details', item: selected, userName });
    }
    if (fullScreen && player) {
      views.push({ kind: 'player', target: player, userName });
    }
    return views;
  }, [fullScreen, selected, player, user?.userName]);
  const covered = openViews.length > 0;
  useViewHistory(openViews, (views) => {
    // An entry from before a sign-out or a change of user does not reopen.
    const usable = views.every((view) => view.userName === user?.userName);
    const details = views.find((view) => view.kind === 'details');
    const playing = views.find((view) => view.kind === 'player');
    setSelected(usable && details ? details.item : null);
    setPlayer(usable && playing ? playing.target : null);
  });

  const closeDetailsForDialogPlayer = () => {
    if (!fullScreen) {
      setSelected(null);
    }
  };

  const playMedia = (item: Media) => {
    if (item.type === 'tv') {
      setSelected(item);
      return;
    }

    closeDetailsForDialogPlayer();
    if (!item.url) {
      return;
    }
    setPlayer({
      title: item.title,
      subtitle: [item.year, item.meta].filter(Boolean).join('  ·  '),
      url: item.url,
      subtitles: item.subtitles,
      mediaId: item.id,
      playbackUser: user?.userName,
    });
  };

  const playExtra = (item: Media, extra: Extra) => {
    closeDetailsForDialogPlayer();
    setPlayer({
      title: extra.title,
      subtitle: `${item.title} extra · ${extra.runtime}`,
      url: extra.url,
      subtitles: extra.subtitles,
      mediaId: extra.id,
      playbackUser: user?.userName,
      playbackKind: 'extra',
    });
  };

  const playSeries = (playback: SeriesPlayback) => {
    closeDetailsForDialogPlayer();
    setPlayer({
      title: playback.title,
      subtitle: playback.subtitle,
      url: playback.url,
      subtitles: playback.subtitles,
      mediaId: playback.nodeId,
      seriesId: playback.seriesId,
      playbackUser: user?.userName,
      playbackKind: 'tv',
    });
  };

  const playNextEpisode = () => {
    if (
      !player
      || player.playbackKind !== 'tv'
      || player.mediaId == null
      || player.seriesId == null
    ) {
      return;
    }

    const detail = seriesDetail.data;
    if (!detail || detail.id !== player.seriesId) {
      return;
    }

    const next = nextEpisodePlayback(
      detail.title ?? '',
      detail.nodes,
      detail.id,
      player.mediaId,
    );
    if (!next) {
      return;
    }

    setPlayer({
      title: next.title,
      subtitle: next.subtitle,
      url: next.url,
      subtitles: next.subtitles,
      mediaId: next.nodeId,
      seriesId: next.seriesId,
      playbackUser: player.playbackUser,
      playbackKind: 'tv',
    });
  };

  const seriesStatus =
    selected?.type !== 'tv'
      ? undefined
      : seriesDetail.isError
        ? 'error'
        : seriesReady
          ? 'ready'
          : 'loading';

  return (
    <Box sx={{ minHeight: '100vh', background: '#090a0c', color: 'white' }}>
      <Box inert={covered} sx={{ visibility: covered ? 'hidden' : 'visible' }}>
        <AppHeader
          search={search}
          onSearchChange={setSearch}
          authenticated={authenticated}
          authPending={authPending}
          email={shownUser?.email}
          userName={shownUser?.userName}
          onLogin={() => setLoginOpen(true)}
          onLogout={() => {
            const playbackUser = user?.userName;
            flushSync(() => {
              setProfileOpen(false);
              setPlayer(null);
            });
            void waitForPlaybackProgressUpdates(playbackUser).then(() => {
              logout.mutate();
            });
          }}
          onProfile={() => setProfileOpen(true)}
          onCredits={() => setCreditsOpen(true)}
        />
        <Hero
          featured={sessionKnown && !catalogueLoading ? featured : null}
          tab={tab}
          signedOut={signedOut}
          onPlay={playMedia}
          onMoreInfo={setSelected}
        />
        <Box
          component="main"
          sx={{ px: { xs: 2, md: 8 }, maxWidth: 1500, mx: 'auto', mt: -1 }}
        >
          <Tabs
            value={tab}
            onChange={(_, value: MediaType) => setTab(value)}
            sx={{
              mb: 4,
              borderBottom: '1px solid rgba(255,255,255,.1)',
              '& .MuiTab-root': {
                color: 'text.secondary',
                px: 0,
                mr: 4,
                fontWeight: 700,
              },
              '& .Mui-selected': { color: 'white' },
            }}
          >
            <Tab value="movie" label="Movies" />
            <Tab value="tv" label="TV series" />
          </Tabs>
          {signedOut ? <SignInPrompt onLogin={() => setLoginOpen(true)} /> : null}
          {sessionKnown && catalogueLoading ? <LinearProgress /> : null}
          {sessionKnown && isError ? (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error instanceof Error ? error.message : 'Unable to load the catalogue'}
            </Alert>
          ) : null}
          {sessionKnown && playbackProgress.isError ? (
            <Alert severity="warning" sx={{ mb: 3 }}>
              Playback progress could not be synchronized.
            </Alert>
          ) : null}
          {sessionKnown && !catalogueLoading ? (
            <>
              <Rail
                title="Continue watching"
                items={continueWatching}
                onOpen={setSelected}
              />
              <Rail
                title={
                  tab === 'movie'
                    ? `All movies (${totalResults})`
                    : `All series (${totalResults})`
                }
                items={data}
                onOpen={setSelected}
              />
              {genreRails.map((rail) => (
                <Rail
                  key={rail.genre}
                  title={`${rail.genre} (${rail.items.length})`}
                  items={rail.items}
                  onOpen={setSelected}
                />
              ))}
              {tab === 'tv' && data.length === 0 ? (
                <Typography color="text.secondary">
                  No TV series found in your library.
                </Typography>
              ) : null}
              {tab === 'movie' && data.length === 0 ? (
                <Typography color="text.secondary">
                  No movies found in your library.
                </Typography>
              ) : null}
            </>
          ) : null}
        </Box>
      </Box>
      <LoginDialog
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onRegister={() => {
          setLoginOpen(false);
          setRegisterOpen(true);
        }}
      />
      <RegisterDialog
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        onLogin={() => {
          setRegisterOpen(false);
          setLoginOpen(true);
        }}
      />
      <ProfileDialog
        open={profileOpen}
        email={shownUser?.email ?? ''}
        userName={shownUser?.userName ?? ''}
        layoutPreference={layout.preference}
        detectedFullScreen={!layout.desktopBrowser}
        onLayoutPreferenceChange={layout.setPreference}
        onClose={() => setProfileOpen(false)}
      />
      <CreditsDialog open={creditsOpen} onClose={() => setCreditsOpen(false)} />
      {fullScreen ? (
        <>
          {selected ? (
            <MediaDetailsPage
              item={selected}
              covered={Boolean(player)}
              seriesStatus={seriesStatus}
              seriesNodes={seriesReady?.nodes}
              onBack={() => setSelected(null)}
              onPlay={playMedia}
              onPlayExtra={playExtra}
              onPlaySeries={playSeries}
            />
          ) : null}
          {player ? (
            <PlayerPage
              target={player}
              onBack={() => setPlayer(null)}
              onEnded={playNextEpisode}
            />
          ) : null}
        </>
      ) : (
        <>
          <MediaDetailsDialog
            item={selected}
            seriesStatus={seriesStatus}
            seriesNodes={seriesReady?.nodes}
            onClose={() => setSelected(null)}
            onPlay={playMedia}
            onPlayExtra={playExtra}
            onPlaySeries={playSeries}
          />
          <PlayerDialog
            target={player}
            onClose={() => setPlayer(null)}
            onEnded={playNextEpisode}
          />
        </>
      )}
    </Box>
  );
}
