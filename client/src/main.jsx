import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { io } from 'socket.io-client';
import {
  Home, Compass, TrendingUp, Library, Heart, Search, Play, Pause, SkipBack,
  SkipForward, Shuffle, Repeat, Volume2, Plus, Share2, Music2, LogIn,
  LogOut, Menu, X, Headphones, MoreHorizontal, LayoutDashboard, UserRound,
  ListMusic, Copy
} from 'lucide-react';
import './style.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const fallback = [
  { _id:'demo-1', title:'Midnight City', artist:'M83', album:'Hurry Up, We’re Dreaming', genre:'Electronic', cover:'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=600', audioUrl:'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', plays:9821 },
  { _id:'demo-2', title:'Golden Hour', artist:'JVKE', album:'this is what ____ feels like', genre:'Pop', cover:'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600', audioUrl:'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', plays:8750 },
  { _id:'demo-3', title:'Weightless', artist:'Marconi Union', album:'Weightless', genre:'Ambient', cover:'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=600', audioUrl:'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', plays:7432 },
  { _id:'demo-4', title:'Electric Feel', artist:'MGMT', album:'Oracular Spectacular', genre:'Indie', cover:'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600', audioUrl:'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3', plays:6910 },
  { _id:'demo-5', title:'Ocean Drive', artist:'Duke Dumont', album:'EP1', genre:'Electronic', cover:'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=600', audioUrl:'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3', plays:6210 },
  { _id:'demo-6', title:'Sunset Lover', artist:'Petit Biscuit', album:'Presence', genre:'Chill', cover:'https://images.unsplash.com/photo-1500534623283-312aade485b7?w=600', audioUrl:'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3', plays:5900 }
];
const moods = [
  ['☀', 'Feel good', 'Pop & upbeat', 'mood-yellow', 'Pop'],
  ['◒', 'Deep focus', 'Ambient & calm', 'mood-purple', 'Ambient'],
  ['✦', 'Late night', 'Electronic & indie', 'mood-blue', 'Electronic'],
  ['♫', 'Easy listening', 'Chill & acoustic', 'mood-pink', 'Chill']
];

async function api(path, options = {}) {
  const token = localStorage.getItem('tb-token');
  const response = await fetch(API + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Error(data.message || 'Request failed');
  return data;
}

function readSharedReference() {
  const shared = new URLSearchParams(window.location.search).get('shared');
  if (!shared) return null;
  const separator = shared.lastIndexOf(':');
  if (separator < 1) return null;
  const index = Number(shared.slice(separator + 1));
  return Number.isInteger(index) && index >= 0
    ? { userId: shared.slice(0, separator), index }
    : null;
}

function TrackList({
  items, loading, error, emptyTitle, emptyText, showRanking = false,
  current, favorites, playlists, onPlay, onFavorite, onShare, onAdd,
  onCreatePlaylist, onRetry
}) {
  if (loading) {
    return <div className="empty-state"><Music2/><h3>Loading music...</h3><p>Please wait while TuneBox loads tracks.</p></div>;
  }
  if (error && !items.length) {
    return <div className="empty-state"><Music2/><h3>Could not load music</h3><p>{error}</p>{onRetry && <button className="text-btn" onClick={onRetry}>Try again ↻</button>}</div>;
  }
  if (!items.length) {
    return <div className="empty-state"><Music2/><h3>{emptyTitle}</h3><p>{emptyText}</p></div>;
  }
  return (
    <div className="track-list">
      {error && <div className="inline-error">Some tracks could not be refreshed: {error}</div>}
      {items.map((song, index) => (
        <div className={`track-row ${current?._id === song._id ? 'selected' : ''}`} key={song._id}>
          <span className="track-number">{showRanking ? `#${index + 1}` : String(index + 1).padStart(2, '0')}</span>
          <button className="cover-wrap" onClick={() => onPlay(song, items)} aria-label={`Play ${song.title}`}>
            <img src={song.cover} alt=""/>
            <span><Play size={15} fill="currentColor"/></span>
          </button>
          <div className="track-info"><b>{song.title}</b><small>{song.artist}</small></div>
          <span className="track-album">{song.album}</span>
          <span className="track-genre">{song.genre}</span>
          <span className="track-plays">{(song.plays || 0).toLocaleString()} plays</span>
          <div className="track-actions">
            <button className={`icon-btn ${favorites.includes(song._id) ? 'liked' : ''}`} onClick={() => onFavorite(song)} title="Like">
              <Heart size={17} fill={favorites.includes(song._id) ? 'currentColor' : 'none'}/>
            </button>
            <button className="icon-btn" onClick={() => onShare(song)} title="Share song"><Share2 size={16}/></button>
            <div className="more-wrap">
              <button className="icon-btn" onClick={event => event.currentTarget.nextSibling.classList.toggle('show')} title="Add to playlist">
                <MoreHorizontal size={18}/>
              </button>
              <div className="more-menu">
                {playlists.map((playlist, playlistIndex) => (
                  <button key={playlistIndex} onClick={() => onAdd(playlistIndex, song)}>Add to {playlist.name}</button>
                ))}
                {!playlists.length && <button onClick={onCreatePlaylist}>Create a playlist</button>}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function App() {
  const [songs, setSongs] = useState(fallback);
  const [songsLoading, setSongsLoading] = useState(true);
  const [songsError, setSongsError] = useState('');
  const [trending, setTrending] = useState([]);
  const [trendingLoading, setTrendingLoading] = useState(true);
  const [trendingError, setTrendingError] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(() => readSharedReference() ? 'Shared Playlist' : 'Home');
  const [sharedReference, setSharedReference] = useState(readSharedReference);
  const [sharedPlaylist, setSharedPlaylist] = useState(null);
  const [sharedLoading, setSharedLoading] = useState(false);
  const [sharedError, setSharedError] = useState('');
  const [current, setCurrent] = useState(null);
  const [playQueue, setPlayQueue] = useState([]);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(.75);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState('off');
  const [user, setUser] = useState(null);
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [authReturnPage, setAuthReturnPage] = useState('Dashboard');
  const [favorites, setFavorites] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [playlistName, setPlaylistName] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [playlistData, setPlaylistData] = useState(null);
  const [playlistLoading, setPlaylistLoading] = useState(false);
  const [playlistError, setPlaylistError] = useState('');
  const [recentlyPlayed, setRecentlyPlayed] = useState(() => {
    try { return JSON.parse(localStorage.getItem('tb-recent') || '[]'); } catch { return []; }
  });
  const [profileForm, setProfileForm] = useState({ name: '', email: '' });
  const [profileError, setProfileError] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [shareLink, setShareLink] = useState('');
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState('');
  const audio = useRef(null);

  const notify = message => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2600);
  };
  const navigate = nextPage => {
    setPage(nextPage);
    setMobileNav(false);
    if (nextPage !== 'Shared Playlist') {
      const url = new URL(window.location.href);
      url.searchParams.delete('shared');
      window.history.replaceState({}, '', url);
    }
  };
  const openAuth = () => {
    setAuthReturnPage(page === 'Login' || page === 'Register' ? 'Dashboard' : page);
    setAuthError('');
    setPage('Login');
  };
  const refreshSongs = async () => {
    setSongsLoading(true);
    setSongsError('');
    try {
      const data = await api('/songs');
      setSongs(data);
    } catch (error) {
      setSongsError(error.message);
    } finally {
      setSongsLoading(false);
    }
  };
  const refreshTrending = async () => {
    setTrendingLoading(true);
    setTrendingError('');
    try {
      setTrending(await api('/songs/trending'));
    } catch (error) {
      setTrendingError(error.message);
    } finally {
      setTrendingLoading(false);
    }
  };

  useEffect(() => {
    refreshSongs();
    refreshTrending();
    if (localStorage.getItem('tb-token')) {
      api('/me').then(account => {
        setUser(account);
        setFavorites(account.favorites || []);
        setPlaylists(account.playlists || []);
      }).catch(() => localStorage.removeItem('tb-token'));
    }
    const socket = io(API.replace(/\/api\/?$/, ''));
    socket.on('trending:update', data => {
      setTrending(data);
      setTrendingLoading(false);
      setTrendingError('');
    });
    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    if (page !== 'Discover') {
      setSearchLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    setSearchLoading(true);
    setSearchResults([]);
    setSearchError('');
    const timer = window.setTimeout(async () => {
      try {
        setSearchResults(await api(`/songs?q=${encodeURIComponent(query.trim())}`, { signal: controller.signal }));
      } catch (error) {
        if (!controller.signal.aborted) setSearchError(error.message);
      } finally {
        if (!controller.signal.aborted) setSearchLoading(false);
      }
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [page, query]);

  useEffect(() => {
    if (!user) {
      setProfileForm({ name: '', email: '' });
      return;
    }
    setProfileForm({ name: user.name || '', email: user.email || '' });
  }, [user]);

  useEffect(() => {
    const match = page.match(/^playlist:(\d+)$/);
    if (!match || !user) return undefined;
    let active = true;
    setPlaylistData(null);
    setShareLink('');
    setPlaylistLoading(true);
    setPlaylistError('');
    api(`/me/playlists/${match[1]}`).then(data => {
      if (active) setPlaylistData(data);
    }).catch(error => {
      if (active) setPlaylistError(error.message);
    }).finally(() => {
      if (active) setPlaylistLoading(false);
    });
    return () => { active = false; };
  }, [page, user]);

  useEffect(() => {
    if (page !== 'Shared Playlist' || !sharedReference) return undefined;
    let active = true;
    setSharedLoading(true);
    setSharedError('');
    api(`/shared/${encodeURIComponent(sharedReference.userId)}/${sharedReference.index}`).then(data => {
      if (active) setSharedPlaylist(data);
    }).catch(error => {
      if (active) setSharedError(error.message);
    }).finally(() => {
      if (active) setSharedLoading(false);
    });
    return () => { active = false; };
  }, [page, sharedReference]);

  useEffect(() => {
    if (!audio.current || !current?.audioUrl) return;
    audio.current.volume = volume;
    audio.current.src = current.audioUrl;
    if (playing) audio.current.play().catch(() => {
      setPlaying(false);
      notify('This track could not be played.');
    });
  }, [current]);

  useEffect(() => {
    if (!audio.current) return;
    audio.current.volume = volume;
    if (playing) audio.current.play().catch(() => {
      setPlaying(false);
      notify('This track could not be played.');
    });
    else audio.current.pause();
  }, [playing, volume]);

  const favoriteSongs = useMemo(
    () => songs.filter(song => favorites.includes(String(song._id))),
    [songs, favorites]
  );
  const playlistIndex = page.startsWith('playlist:') ? Number(page.split(':')[1]) : -1;

  const playTrack = (song, queue = songs) => {
    if (!song) return;
    const nextQueue = queue.length ? queue : [song];
    setPlayQueue(nextQueue);
    setCurrent(song);
    setPlaying(true);
    setProgress(0);
    setRecentlyPlayed(previous => {
      const recent = [song, ...previous.filter(item => item._id !== song._id)].slice(0, 6);
      localStorage.setItem('tb-recent', JSON.stringify(recent));
      return recent;
    });
    api(`/songs/${song._id}/play`, { method: 'POST' }).then(updated => {
      setSongs(previous => previous.map(item => item._id === updated._id ? updated : item));
    }).catch(error => notify(`Play count was not updated: ${error.message}`));
  };
  const playAdjacent = (direction, automatic = false) => {
    const queue = playQueue.length ? playQueue : songs;
    if (!queue.length) return;
    const currentIndex = queue.findIndex(song => song._id === current?._id);
    if (currentIndex < 0) {
      playTrack(queue[0], queue);
      return;
    }
    if (automatic && direction > 0 && currentIndex === queue.length - 1 && repeatMode !== 'all') {
      setPlaying(false);
      setProgress(0);
      return;
    }
    let nextIndex;
    if (shuffle && queue.length > 1) {
      do { nextIndex = Math.floor(Math.random() * queue.length); }
      while (nextIndex === currentIndex);
    } else {
      nextIndex = (currentIndex + direction + queue.length) % queue.length;
    }
    playTrack(queue[nextIndex], queue);
  };
  const toggleFavorite = async song => {
    if (!user) {
      openAuth();
      return;
    }
    try {
      const data = await api(`/me/favorites/${encodeURIComponent(song._id)}`, { method: 'POST' });
      setFavorites(data.favorites);
    } catch (error) {
      notify(error.message);
    }
  };
  const authenticate = async event => {
    event.preventDefault();
    setAuthError('');
    const mode = page === 'Register' ? 'register' : 'login';
    try {
      const data = await api(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(authForm) });
      localStorage.setItem('tb-token', data.token);
      setUser(data.user);
      setFavorites(data.user.favorites || []);
      setPlaylists(data.user.playlists || []);
      setAuthForm({ name: '', email: '', password: '' });
      navigate(authReturnPage || 'Dashboard');
      notify(`Welcome${data.user.name ? ` back, ${data.user.name}` : ''}!`);
    } catch (error) {
      setAuthError(error.message);
    }
  };
  const createPlaylist = async () => {
    if (!user) {
      openAuth();
      return;
    }
    try {
      const data = await api('/me/playlists', { method: 'POST', body: JSON.stringify({ name: playlistName }) });
      setPlaylists(data.playlists);
      setPlaylistName('');
      setShowCreate(false);
      notify('Playlist created');
    } catch (error) {
      notify(error.message);
    }
  };
  const addToPlaylist = async (index, song) => {
    if (!user) {
      openAuth();
      return;
    }
    try {
      const data = await api(`/me/playlists/${index}/songs/${encodeURIComponent(song._id)}`, { method: 'POST' });
      setPlaylists(data.playlists);
      notify('Added to playlist');
    } catch (error) {
      notify(error.message);
    }
  };
  const togglePlaylistVisibility = async () => {
    if (!playlistData) return;
    try {
      const isPublic = !playlistData.isPublic;
      const data = await api(`/me/playlists/${playlistIndex}/visibility`, {
        method: 'PUT',
        body: JSON.stringify({ isPublic })
      });
      setPlaylists(data.playlists);
      setPlaylistData(previous => ({ ...previous, isPublic }));
      if (isPublic && user) {
        const url = new URL(window.location.href);
        url.searchParams.set('shared', `${user.id}:${playlistIndex}`);
        const link = url.toString();
        setShareLink(link);
        try {
          await navigator.clipboard.writeText(link);
          notify('Playlist published and link copied');
        } catch {
          notify('Playlist published. Copy the share link shown below.');
        }
      } else {
        setShareLink('');
        notify('Playlist is now private');
      }
    } catch (error) {
      notify(error.message);
    }
  };
  const copyPlaylistLink = async () => {
    if (!user || playlistIndex < 0) return;
    const url = new URL(window.location.href);
    url.searchParams.set('shared', `${user.id}:${playlistIndex}`);
    const link = url.toString();
    setShareLink(link);
    try {
      await navigator.clipboard.writeText(link);
      notify('Playlist link copied');
    } catch {
      notify('Copy the share link shown below.');
    }
  };
  const handleTrackEnded = () => {
    if (repeatMode === 'one' && audio.current) {
      audio.current.currentTime = 0;
      audio.current.play().catch(() => setPlaying(false));
      return;
    }
    playAdjacent(1, true);
  };
  const saveProfile = async event => {
    event.preventDefault();
    setProfileError('');
    setProfileSaving(true);
    try {
      const account = await api('/me/profile', { method: 'PATCH', body: JSON.stringify(profileForm) });
      setUser(account);
      setProfileError('');
      notify('Profile updated');
    } catch (error) {
      setProfileError(error.message);
    } finally {
      setProfileSaving(false);
    }
  };
  const shareSong = async song => {
    const url = `${window.location.origin}/?song=${encodeURIComponent(song._id)}`;
    try {
      await navigator.clipboard.writeText(url);
      notify('Song link copied');
    } catch {
      notify('Could not copy the song link');
    }
  };
  const logout = () => {
    localStorage.removeItem('tb-token');
    setUser(null);
    setFavorites([]);
    setPlaylists([]);
    navigate('Home');
    notify('Signed out');
  };
  const fmt = number => {
    if (!Number.isFinite(number)) return '0:00';
    return `${Math.floor(number / 60)}:${String(Math.floor(number % 60)).padStart(2, '0')}`;
  };
  const trackProps = {
    current, favorites, playlists, onPlay: playTrack, onFavorite: toggleFavorite,
    onShare: shareSong, onAdd: addToPlaylist,
    onCreatePlaylist: () => user ? setShowCreate(true) : openAuth()
  };

  if (page === 'Login' || page === 'Register') {
    const registering = page === 'Register';
    return (
      <div className="auth-view">
        <form className="auth-card" onSubmit={authenticate}>
          <button type="button" className="auth-back text-btn" onClick={() => navigate(authReturnPage)}>← Back to TuneBox</button>
          <div className="modal-brand"><Headphones/> tune<span>box</span></div>
          <h1>{registering ? 'Create your account' : 'Welcome back'}</h1>
          <p>{registering ? 'Join TuneBox and make every day a playlist.' : 'Sign in and get back to your music.'}</p>
          {registering && <input placeholder="Your name" value={authForm.name} onChange={event => setAuthForm({ ...authForm, name: event.target.value })} required/>}
          <input type="email" placeholder="Email address" value={authForm.email} onChange={event => setAuthForm({ ...authForm, email: event.target.value })} required/>
          <input type="password" placeholder="Password (6+ characters)" minLength="6" value={authForm.password} onChange={event => setAuthForm({ ...authForm, password: event.target.value })} required/>
          {authError && <div className="form-error">{authError}</div>}
          <button className="primary-btn full-btn">{registering ? 'Create account' : 'Sign in'}</button>
          <div className="switch-auth">
            {registering ? 'Already have an account?' : 'New to TuneBox?'}
            <button type="button" onClick={() => { setAuthError(''); setPage(registering ? 'Login' : 'Register'); }}>
              {registering ? 'Sign in' : 'Create account'}
            </button>
          </div>
        </form>
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }

  const nav = [
    ['Home', Home], ['Dashboard', LayoutDashboard], ['Trending', TrendingUp],
    ['Your Library', Library], ['Liked Songs', Heart], ['Profile', UserRound]
  ];
  const heading = page === 'Home' ? 'Feel the music.'
    : page === 'Dashboard' ? `Welcome${user?.name ? `, ${user.name}` : ' to TuneBox'}.`
      : page === 'Trending' ? 'What’s hot right now.'
        : page === 'Liked Songs' ? 'Your favourite tracks.'
          : page === 'Your Library' ? 'Your music, together.'
            : page === 'Profile' ? 'Your profile.'
              : page === 'Shared Playlist' ? sharedPlaylist?.name || 'Shared playlist'
                : page.startsWith('playlist:') ? playlistData?.name || playlists[playlistIndex]?.name || 'Playlist'
                  : 'Find your next favourite.';
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
        <div className="brand">
          <span className="brand-icon"><Headphones size={21}/></span>
          <span>tune<span className="accent">box</span></span>
          <button className="mobile-close" onClick={() => setMobileNav(false)}><X/></button>
        </div>
        <div className="nav-label">MENU</div>
        {nav.map(([label, Icon]) => (
          <button key={label} className={`nav-item ${page === label ? 'active' : ''}`} onClick={() => navigate(label)}>
            <Icon size={18}/>{label}
          </button>
        ))}
        <div className="side-divider"/>
        <div className="library-head">
          <span className="nav-label">YOUR PLAYLISTS</span>
          <button className="icon-btn" onClick={() => user ? setShowCreate(true) : openAuth()} title="Create playlist"><Plus size={17}/></button>
        </div>
        {playlists.map((playlist, index) => (
          <button className="playlist-link" key={playlist._id || index} onClick={() => navigate(`playlist:${index}`)}>
            <span className="playlist-dot"/>{playlist.name}
          </button>
        ))}
        {!playlists.length && <p className="side-hint">Your playlists will appear here.</p>}
        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-icon">♫</div><b>Music sounds better together.</b>
            <p>Create playlists and share your discoveries.</p>
            <button onClick={() => user ? setShowCreate(true) : openAuth()}>Get started</button>
          </div>
          <div className="profile-row">
            <div className="avatar">{user?.name?.[0]?.toUpperCase() || 'G'}</div>
            <div className="profile-text"><b>{user?.name || 'Guest listener'}</b><small>{user ? 'Free account' : 'Sign in to sync'}</small></div>
            {user
              ? <button className="icon-btn" onClick={logout} title="Sign out"><LogOut size={16}/></button>
              : <button className="icon-btn" onClick={openAuth} title="Sign in"><LogIn size={16}/></button>}
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-btn" onClick={() => setMobileNav(true)}><Menu/></button>
          <div className="search-wrap">
            <Search size={18}/>
            <input value={query} onChange={event => { setQuery(event.target.value); navigate('Discover'); }} placeholder="Search songs, artists, albums..."/>
            <kbd>⌘ K</kbd>
          </div>
          <div className="top-actions">
            <span className="live-dot"/> <span className="live-label">LIVE UPDATES</span>
            <button className="avatar top-avatar" onClick={() => navigate(user ? 'Profile' : 'Login')}>{user?.name?.[0]?.toUpperCase() || 'G'}</button>
          </div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span className="eyebrow-line"/> YOUR SOUNDTRACK STARTS HERE</div>
              <h1>{heading}</h1>
              <p className="subhead">A little rhythm can change your whole day.</p>
            </div>
            <div className="welcome-art">
              <div className="art-ring ring-one"/><div className="art-ring ring-two"/>
              <div className="art-disc"><div className="disc-center"><Music2 size={27}/></div></div>
              <span className="music-note note-one">♪</span><span className="music-note note-two">♫</span>
            </div>
          </section>

          {page === 'Home' && <>
            <section className="hero">
              <div className="hero-copy">
                <span className="pill"><span/> EDITOR’S PICK</span>
                <h2>Let the good<br/>vibes <em>find you.</em></h2>
                <p>Discover sounds that move you. Your next favourite track is one click away.</p>
                <button className="primary-btn" onClick={() => playTrack(songs[0], songs)}><Play size={16} fill="currentColor"/> Play something good</button>
              </div>
              <div className="hero-visual">
                <div className="hero-glow"/><img src={songs[1]?.cover} alt="Album artwork"/>
                <div className="floating-tag"><span className="equalizer"><i/><i/><i/><i/></span><span><b>Now playing</b><small>{songs[1]?.title} · {songs[1]?.artist}</small></span></div>
              </div>
            </section>
            <section className="section">
              <div className="section-heading"><div><span className="section-kicker">HANDPICKED FOR YOU</span><h2>Made for your mood</h2></div></div>
              <div className="mood-grid">
                {moods.map(([icon, title, subtitle, style, genre]) => (
                  <button className={`mood-card ${style}`} key={title} onClick={() => { setQuery(genre); navigate('Discover'); }}>
                    <span>{icon}</span><b>{title}</b><small>{subtitle}</small>
                  </button>
                ))}
              </div>
            </section>
            <section className="section">
              <div className="section-heading"><div><span className="section-kicker">THE GOOD STUFF</span><h2>Popular right now</h2></div><button className="text-btn" onClick={() => navigate('Trending')}>See trending <span>↗</span></button></div>
              <TrackList {...trackProps} items={songs} loading={songsLoading} error={songsError} emptyTitle="No songs available yet" emptyText="Music will appear here when the catalogue is ready." onRetry={refreshSongs}/>
            </section>
            <section className="section bottom-section">
              <div className="section-heading"><div><span className="section-kicker">FRESH FROM THE COMMUNITY</span><h2>Trending artists</h2></div></div>
              <div className="artist-row">
                {[
                  ['M83', 'Electronic', 'https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?w=300'],
                  ['JVKE', 'Pop', 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=300'],
                  ['Petit Biscuit', 'Chill', 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=300'],
                  ['MGMT', 'Indie', 'https://images.unsplash.com/photo-1506157786151-b8491531f063?w=300']
                ].map(([name, genre, image]) => (
                  <div className="artist-card" key={name}><img src={image} alt=""/><b>{name}</b><small>{genre} artist</small></div>
                ))}
              </div>
            </section>
          </>}

          {page === 'Dashboard' && <>
            <section className="dashboard-stats">
              <button className="dashboard-card" onClick={() => navigate('Liked Songs')}><Heart/><span><b>{favoriteSongs.length}</b><small>Favourite songs</small></span></button>
              <button className="dashboard-card" onClick={() => navigate('Your Library')}><ListMusic/><span><b>{playlists.length}</b><small>Your playlists</small></span></button>
              <button className="dashboard-card" onClick={() => navigate('Trending')}><TrendingUp/><span><b>{trending.length}</b><small>Trending tracks</small></span></button>
            </section>
            <section className="section">
              <div className="section-heading"><div><span className="section-kicker">YOUR LISTENING</span><h2>Recently played</h2></div></div>
              <TrackList {...trackProps} items={recentlyPlayed} loading={false} emptyTitle="Nothing played yet" emptyText="Play a track and it will appear here."/>
            </section>
            <section className="section dashboard-shortcuts">
              <button className="shortcut-card" onClick={() => navigate('Discover')}><Search/><span><b>Find a new favourite</b><small>Search the TuneBox catalogue</small></span></button>
              <button className="shortcut-card" onClick={() => user ? setShowCreate(true) : openAuth()}><Plus/><span><b>Create a playlist</b><small>Build a collection for your mood</small></span></button>
              <button className="shortcut-card" onClick={() => navigate('Profile')}><UserRound/><span><b>Your account</b><small>{user?.email || 'Sign in to sync your library'}</small></span></button>
            </section>
          </>}

          {page === 'Your Library' && <section className="section">
            <div className="section-heading"><div><span className="section-kicker">YOUR COLLECTION</span><h2>My playlists</h2></div><button className="primary-btn" onClick={() => user ? setShowCreate(true) : openAuth()}><Plus size={16}/> Create playlist</button></div>
            {playlists.length
              ? <div className="library-grid">{playlists.map((playlist, index) => (
                <button className="library-card" key={playlist._id || index} onClick={() => navigate(`playlist:${index}`)}>
                  <Music2/><b>{playlist.name}</b><small>{playlist.songs?.length || 0} songs · {playlist.isPublic ? 'Public' : 'Private'}</small>
                </button>
              ))}</div>
              : <div className="empty-state"><Library/><h3>No playlists yet</h3><p>Create your first playlist to start building your library.</p><button className="primary-btn" onClick={() => user ? setShowCreate(true) : openAuth()}>Create a playlist</button></div>}
          </section>}

          {page === 'Liked Songs' && <section className="section">
            <div className="section-heading"><div><span className="section-kicker">YOUR COLLECTION</span><h2>Liked songs <span className="count-badge">{favoriteSongs.length}</span></h2></div></div>
            <TrackList {...trackProps} items={favoriteSongs} loading={songsLoading} error={songsError} emptyTitle="No favourite songs yet" emptyText="Tap the heart on any track to save it here."/>
          </section>}

          {page === 'Trending' && <section className="section">
            <div className="section-heading"><div><span className="section-kicker">UPDATED IN REAL TIME</span><h2>Trending now</h2></div></div>
            <TrackList {...trackProps} items={trending} loading={trendingLoading} error={trendingError} showRanking emptyTitle="No trending tracks yet" emptyText="Tracks will appear here as soon as the catalogue is available." onRetry={refreshTrending}/>
          </section>}

          {page === 'Discover' && <section className="section">
            <div className="section-heading"><div><span className="section-kicker">SEARCH THE CATALOGUE</span><h2>{query ? `Results for “${query}”` : 'All music'}</h2></div></div>
            <TrackList {...trackProps} items={searchResults} loading={searchLoading} error={searchError} emptyTitle="No tracks found" emptyText="Try another song, artist, album, or genre."/>
            {searchError && !searchLoading && <button className="text-btn retry-button" onClick={() => setQuery(value => `${value} `)}>Retry search ↻</button>}
          </section>}

          {page.startsWith('playlist:') && <section className="section">
            <div className="section-heading">
              <div><span className="section-kicker">YOUR COLLECTION</span><h2>Playlist tracks</h2></div>
              {playlistData && <div className="playlist-controls">
                <button className="text-btn" onClick={togglePlaylistVisibility}>{playlistData.isPublic ? 'Make private' : 'Publish playlist'}</button>
                {playlistData.isPublic && user && <button className="icon-btn" title="Copy playlist link" onClick={copyPlaylistLink}><Share2 size={17}/></button>}
              </div>}
            </div>
            {shareLink && <div className="share-link-box"><input readOnly value={shareLink}/><button className="icon-btn" onClick={async () => { try { await navigator.clipboard.writeText(shareLink); notify('Share link copied'); } catch { notify('Could not copy the link'); } }} title="Copy link"><Copy size={16}/></button></div>}
            {playlistData?.description && <p className="subhead playlist-description">{playlistData.description}</p>}
            <TrackList {...trackProps} items={playlistData?.songs || []} loading={playlistLoading} error={playlistError} emptyTitle="This playlist is empty" emptyText="Discover music and add tracks using the track menu."/>
            <button className="text-btn" onClick={() => navigate('Discover')}>Discover music ↗</button>
          </section>}

          {page === 'Profile' && <section className="section profile-panel">
            <div className="section-heading"><div><span className="section-kicker">ACCOUNT SETTINGS</span><h2>Your profile</h2></div></div>
            {user
              ? <form className="profile-form" onSubmit={saveProfile}>
                <div className="profile-summary"><div className="avatar profile-avatar">{user.name?.[0]?.toUpperCase() || 'U'}</div><div><b>{user.name}</b><small>{user.email}</small></div></div>
                <label>Name<input value={profileForm.name} onChange={event => setProfileForm({ ...profileForm, name: event.target.value })} required/></label>
                <label>Email address<input type="email" value={profileForm.email} onChange={event => setProfileForm({ ...profileForm, email: event.target.value })} required/></label>
                {profileError && <div className="form-error">{profileError}</div>}
                <button className="primary-btn" disabled={profileSaving}>{profileSaving ? 'Saving...' : 'Save profile'}</button>
              </form>
              : <div className="empty-state"><UserRound/><h3>Sign in to view your profile</h3><p>Your account details and library are available after signing in.</p><button className="primary-btn" onClick={openAuth}>Sign in</button></div>}
          </section>}

          {page === 'Shared Playlist' && <section className="section">
            <div className="section-heading"><div><span className="section-kicker">SHARED WITH YOU</span><h2>{sharedPlaylist?.name || 'Shared playlist'}</h2></div></div>
            {sharedPlaylist && <p className="subhead shared-by">Shared by {sharedPlaylist.owner || 'a TuneBox listener'}{sharedPlaylist.description ? ` · ${sharedPlaylist.description}` : ''}</p>}
            <TrackList {...trackProps} items={sharedPlaylist?.songs || []} loading={sharedLoading} error={sharedError} emptyTitle="This playlist has no available songs" emptyText="The owner has not added tracks to this public playlist."/>
          </section>}

          {!['Home', 'Dashboard', 'Your Library', 'Liked Songs', 'Trending', 'Discover', 'Profile', 'Shared Playlist'].includes(page) && !page.startsWith('playlist:') && null}
        </div>
      </main>

      <div className="player">
        <div className="now-playing">
          {current ? <>
            <img src={current.cover} alt=""/>
            <div><b>{current.title}</b><small>{current.artist}</small></div>
            <button className={`icon-btn ${favorites.includes(current._id) ? 'liked' : ''}`} onClick={() => toggleFavorite(current)} title="Like current track">
              <Heart size={17} fill={favorites.includes(current._id) ? 'currentColor' : 'none'}/>
            </button>
          </> : <>
            <div className="player-placeholder"><Music2/></div><div><b>Choose a track</b><small>Your music awaits</small></div>
          </>}
        </div>
        <div className="player-center">
          <div className="player-controls">
            <button className={`control-btn mode-btn ${shuffle ? 'mode-active' : ''}`} onClick={() => setShuffle(value => !value)} title={`Shuffle ${shuffle ? 'on' : 'off'}`} aria-pressed={shuffle}><Shuffle size={16}/></button>
            <button className="control-btn" onClick={() => playAdjacent(-1)} title="Previous track"><SkipBack size={19} fill="currentColor"/></button>
            <button className="play-main" onClick={() => current ? setPlaying(value => !value) : playTrack(songs[0], songs)} title={playing ? 'Pause' : 'Play'}>
              {playing ? <Pause size={19} fill="currentColor"/> : <Play size={19} fill="currentColor"/>}
            </button>
            <button className="control-btn" onClick={() => playAdjacent(1)} title="Next track"><SkipForward size={19} fill="currentColor"/></button>
            <button className={`control-btn mode-btn ${repeatMode !== 'off' ? 'mode-active' : ''}`} onClick={() => setRepeatMode(mode => mode === 'off' ? 'all' : mode === 'all' ? 'one' : 'off')} title={`Repeat ${repeatMode}`} aria-label={`Repeat ${repeatMode}`}>
              <Repeat size={16}/>{repeatMode === 'one' && <span className="repeat-one">1</span>}
            </button>
          </div>
          <div className="progress-row">
            <span>{fmt(progress)}</span>
            <input type="range" min="0" max={duration || 100} value={progress} onChange={event => { setProgress(+event.target.value); if (audio.current) audio.current.currentTime = +event.target.value; }}/>
            <span>{fmt(duration)}</span>
          </div>
        </div>
        <div className="player-volume"><Volume2 size={18}/><input type="range" min="0" max="1" step=".01" value={volume} onChange={event => setVolume(+event.target.value)}/></div>
        <audio ref={audio} onTimeUpdate={event => setProgress(event.currentTarget.currentTime)} onLoadedMetadata={event => setDuration(event.currentTarget.duration)} onEnded={handleTrackEnded}/>
      </div>

      {toast && <div className="toast">{toast}</div>}
      {showCreate && <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
        <div className="modal" onClick={event => event.stopPropagation()}>
          <button className="modal-close" onClick={() => setShowCreate(false)}><X/></button>
          <div className="modal-brand"><Plus/> NEW PLAYLIST</div><h2>Create a playlist</h2><p>Give your collection a name.</p>
          <input placeholder="e.g. Sunday morning" value={playlistName} onChange={event => setPlaylistName(event.target.value)} onKeyDown={event => event.key === 'Enter' && createPlaylist()}/>
          <button className="primary-btn full-btn" onClick={createPlaylist}>Create playlist</button>
        </div>
      </div>}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App/>);
