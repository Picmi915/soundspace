import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Home, Compass, Library, ListMusic, Upload, UserRound, Settings,
  Search, Play, Pause, SkipBack, SkipForward, Shuffle, Repeat2,
  Heart, MoreHorizontal, Plus, Music2, Volume2, Sun, Moon, LogIn,
  LogOut, X, Headphones, Disc3
} from "lucide-react";
import { supabase } from "./supabase";

const starter = [
  { id:"demo-1", title:"Night Drive", artist:"The Midnight", album:"Endless Summer", color:"#f0a36a", duration:"3:42", demo:true },
  { id:"demo-2", title:"Sunset Lover", artist:"Petit Biscuit", album:"Presence", color:"#e9a7a0", duration:"3:56", demo:true },
  { id:"demo-3", title:"A Moment Apart", artist:"ODESZA", album:"A Moment Apart", color:"#9bb4c8", duration:"3:54", demo:true },
  { id:"demo-4", title:"Intro", artist:"The xx", album:"xx", color:"#b2a9ca", duration:"2:07", demo:true }
];

const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};

export default function App() {
  const [tracks, setTracks] = useState(() => read("ss-tracks", starter));
  const [playlists, setPlaylists] = useState(() => read("ss-playlists", [{id:"liked",name:"Улюблене",trackIds:[]}]));
  const [liked, setLiked] = useState(() => read("ss-liked", []));
  const [current, setCurrent] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [section, setSection] = useState("Home");
  const [query, setQuery] = useState("");
  const [dark, setDark] = useState(() => read("ss-dark", false));
  const [modal, setModal] = useState("");
  const [playlistName, setPlaylistName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const audioRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => localStorage.setItem("ss-tracks", JSON.stringify(tracks.filter(t => !t.fileUrl))), [tracks]);
  useEffect(() => localStorage.setItem("ss-playlists", JSON.stringify(playlists)), [playlists]);
  useEffect(() => localStorage.setItem("ss-liked", JSON.stringify(liked)), [liked]);
  useEffect(() => localStorage.setItem("ss-dark", JSON.stringify(dark)), [dark]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({data}) => setUser(data.session?.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    if (current?.fileUrl) {
      audio.src = current.fileUrl;
      if (playing) audio.play().catch(() => setPlaying(false));
    } else {
      audio.pause();
      audio.removeAttribute("src");
    }
  }, [current, volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !current?.fileUrl) return;
    if (playing) audio.play().catch(() => setPlaying(false)); else audio.pause();
  }, [playing]);

  const visibleTracks = useMemo(() => {
    let list = tracks;
    if (section === "Liked") list = tracks.filter(t => liked.includes(t.id));
    if (section.startsWith("playlist:")) {
      const p = playlists.find(x => x.id === section.slice(9));
      list = tracks.filter(t => p?.trackIds.includes(t.id));
    }
    if (query.trim()) list = list.filter(t => `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(query.toLowerCase()));
    return list;
  }, [tracks, liked, section, playlists, query]);

  const playTrack = (track) => {
    setCurrent(track);
    setPlaying(true);
    if (track.demo) setMessage("Демо-трек: додай власний аудіофайл, щоб прослухати справжню музику.");
    else setMessage("");
  };
  const toggleLike = (id) => setLiked(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id]);
  const createPlaylist = () => {
    if (!playlistName.trim()) return;
    setPlaylists(old => [...old, {id: crypto.randomUUID(), name: playlistName.trim(), trackIds:[]}]);
    setPlaylistName(""); setModal("");
  };
  const addToPlaylist = (playlistId, trackId) => {
    setPlaylists(old => old.map(p => p.id === playlistId ? {...p, trackIds: p.trackIds.includes(trackId) ? p.trackIds : [...p.trackIds, trackId]} : p));
    setMessage("Трек додано до плейлиста.");
  };
  const uploadFiles = async (files) => {
    const incoming = [...files].filter(f => f.type.startsWith("audio/"));
    if (!incoming.length) { setMessage("Вибери аудіофайл (MP3, WAV, FLAC тощо)."); return; }
    const added = incoming.map(file => ({
      id: crypto.randomUUID(), title: file.name.replace(/\.[^.]+$/, ""), artist:"Твоя музика",
      album:"Завантажені треки", color:["#f2a36b","#a8b9d1","#b6a8c9","#d9b28d"][Math.floor(Math.random()*4)],
      duration:"—", fileUrl:URL.createObjectURL(file), file
    }));
    setTracks(old => [...added, ...old]);
    setCurrent(added[0]); setPlaying(true); setMessage("Файл додано. Поки що він доступний у цій вкладці; для постійного зберігання налаштуй Supabase Storage.");
    setSection("Library");
  };
  const auth = async (kind) => {
    if (!supabase) { setMessage("Спочатку підключи Supabase: створи проєкт і заповни .env (інструкція в README)."); return; }
    const result = kind === "signup"
      ? await supabase.auth.signUp({email, password})
      : await supabase.auth.signInWithPassword({email, password});
    setMessage(result.error?.message ?? (kind === "signup" ? "Перевір пошту для підтвердження акаунта." : "Вхід виконано."));
    if (!result.error) setModal("");
  };
  const logout = async () => { await supabase?.auth.signOut(); setUser(null); };

  const nav = [
    {label:"Home", icon:Home}, {label:"Discover", icon:Compass},
    {label:"Library", icon:Library}, {label:"Liked", icon:Heart}
  ];

  return <div className={dark ? "app dark" : "app"}>
    <header className="topbar">
      <a className="brand" href="#" onClick={e=>{e.preventDefault();setSection("Home")}}><span className="brand-mark"><Headphones size={19}/></span><b>soundspace</b></a>
      <div className="search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Пошук треків, виконавців..." /></div>
      <div className="top-actions">
        <button className="icon-btn theme-toggle" onClick={()=>setDark(!dark)} title="Змінити тему">{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
        {user ? <button className="login-btn" onClick={logout}><LogOut size={16}/> Вийти</button> : <button className="login-btn" onClick={()=>setModal("auth")}><UserRound size={16}/> Увійти</button>}
      </div>
    </header>

    <div className="layout">
      <aside className="sidebar">
        <div className="side-label">МЕНЮ</div>
        {nav.map(({label,icon:Icon})=><button key={label} className={`nav-item ${section===label?"active":""}`} onClick={()=>setSection(label)}><Icon size={18}/>{label==="Home"?"Головна":label==="Discover"?"Відкрити":label==="Library"?"Бібліотека":"Улюблене"}</button>)}
        <div className="side-divider"/>
        <div className="side-heading"><span>ПЛЕЙЛИСТИ</span><button className="tiny-btn" onClick={()=>setModal("playlist")} title="Створити плейлист"><Plus size={17}/></button></div>
        {playlists.map(p=><button key={p.id} className={`nav-item playlist-link ${section===`playlist:${p.id}`?"active":""}`} onClick={()=>setSection(`playlist:${p.id}`)}><ListMusic size={17}/><span>{p.name}</span></button>)}
        <button className="nav-item upload-side" onClick={()=>fileRef.current?.click()}><Upload size={18}/>Завантажити музику</button>
        <div className="sidebar-bottom"><div className="mini-note">Твоя музика.<br/>Твій простір.</div><button className="nav-item" onClick={()=>setModal("settings")}><Settings size={18}/>Налаштування</button></div>
      </aside>

      <main className="main">
        {section==="Home" ? <>
          <section className="welcome">
            <div><div className="eyebrow">ТВІЙ МУЗИЧНИЙ ПРОСТІР</div><h1>Музика, яка<br/><span>відчувається.</span></h1><p>Збирай улюблені треки та створюй власний саундтрек.</p><button className="primary-btn" onClick={()=>setSection("Library")}><Library size={17}/> До бібліотеки</button></div>
            <div className="hero-art"><div className="hero-disc"><Disc3 size={100} strokeWidth={0.8}/></div><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/></div>
          </section>
          <section className="section-block">
            <div className="section-title"><div><div className="eyebrow">ТВОЯ КОЛЕКЦІЯ</div><h2>Нещодавно додані</h2></div><button className="text-btn" onClick={()=>setSection("Library")}>Уся бібліотека <span>→</span></button></div>
            <TrackList tracks={tracks.slice(0,4)} current={current} playing={playing} playTrack={playTrack} liked={liked} toggleLike={toggleLike} playlists={playlists} addToPlaylist={addToPlaylist}/>
          </section>
          <section className="section-block">
            <div className="section-title"><div><div className="eyebrow">ЗБЕРЕЖЕНЕ</div><h2>Твої плейлисти</h2></div><button className="text-btn" onClick={()=>setModal("playlist")}>Створити <span>+</span></button></div>
            <div className="playlist-grid">{playlists.map(p=><button className="playlist-card" key={p.id} onClick={()=>setSection(`playlist:${p.id}`)}><div className="playlist-cover"><ListMusic size={31}/></div><b>{p.name}</b><small>{p.trackIds.length} треків</small></button>)}</div>
          </section>
        </> : <>
          <div className="page-heading"><div className="eyebrow">SOUNDSPACE / {section.startsWith("playlist:")?"PLAYLIST":section.toUpperCase()}</div><h1>{section==="Library"?"Твоя бібліотека":section==="Liked"?"Улюблене":section==="Discover"?"Відкрити музику":playlists.find(p=>`playlist:${p.id}`===section)?.name || "Музика"}</h1><p>Усе, що хочеться слухати знову.</p></div>
          {section==="Discover" && <div className="upload-prompt"><div className="upload-icon"><Upload/></div><div><b>Додай музику до своєї колекції</b><p>Завантаж аудіофайли зі свого пристрою.</p></div><button className="primary-btn" onClick={()=>fileRef.current?.click()}>Завантажити</button></div>}
          <TrackList tracks={visibleTracks} current={current} playing={playing} playTrack={playTrack} liked={liked} toggleLike={toggleLike} playlists={playlists} addToPlaylist={addToPlaylist}/>
          {!visibleTracks.length && <div className="empty"><Music2 size={34}/><b>Тут поки порожньо</b><span>Додай треки або зміни пошуковий запит.</span><button className="primary-btn" onClick={()=>fileRef.current?.click()}>Завантажити музику</button></div>}
        </>}
        {message && <div className="toast" role="status"><span>{message}</span><button onClick={()=>setMessage("")}><X size={15}/></button></div>}
      </main>
    </div>

    <footer className="player">
      <div className="now-playing">{current ? <><div className="cover-small" style={{background:current.color}}><Music2 size={19}/></div><div className="now-meta"><b>{current.title}</b><span>{current.artist}</span></div><button className={`icon-btn ${liked.includes(current.id)?"liked":""}`} onClick={()=>toggleLike(current.id)}><Heart size={17} fill={liked.includes(current.id)?"currentColor":"none"}/></button></> : <div className="now-placeholder"><Music2 size={19}/> Вибери трек для відтворення</div>}</div>
      <div className="player-center"><div className="controls"><button className="icon-btn" title="Перемішати"><Shuffle size={16}/></button><button className="icon-btn" onClick={()=>{const i=tracks.findIndex(t=>t.id===current?.id);playTrack(tracks[(i-1+tracks.length)%tracks.length])}}><SkipBack size={18}/></button><button className="play-button" onClick={()=>current&&setPlaying(!playing)}>{playing?<Pause size={17} fill="currentColor"/>:<Play size={17} fill="currentColor"/>}</button><button className="icon-btn" onClick={()=>{const i=tracks.findIndex(t=>t.id===current?.id);playTrack(tracks[(i+1)%tracks.length])}}><SkipForward size={18}/></button><button className="icon-btn" title="Повтор"><Repeat2 size={16}/></button></div><div className="timeline"><span>{current?.fileUrl&&audioRef.current?.currentTime?formatTime(audioRef.current.currentTime):"0:00"}</span><input type="range" min="0" max="100" value={progress} onChange={e=>{setProgress(+e.target.value);if(audioRef.current?.duration)audioRef.current.currentTime=audioRef.current.duration*(+e.target.value/100)}}/><span>{current?.duration||"0:00"}</span></div></div>
      <div className="player-extra"><Volume2 size={17}/><input aria-label="Гучність" type="range" min="0" max="1" step="0.01" value={volume} onChange={e=>setVolume(+e.target.value)}/></div>
    </footer>
    <audio ref={audioRef} onTimeUpdate={e=>{if(e.currentTarget.duration)setProgress(e.currentTarget.currentTime/e.currentTarget.duration*100)}} onEnded={()=>setPlaying(false)}/>
    <input ref={fileRef} type="file" accept="audio/*" multiple hidden onChange={e=>uploadFiles(e.target.files)}/>

    {modal==="playlist" && <Modal title="Новий плейлист" close={()=>setModal("")}><label>Назва плейлиста<input autoFocus value={playlistName} onChange={e=>setPlaylistName(e.target.value)} placeholder="Наприклад, Late night"/></label><button className="primary-btn full" onClick={createPlaylist}>Створити плейлист</button></Modal>}
    {modal==="auth" && <Modal title="Твій акаунт" close={()=>setModal("")}><p className="modal-copy">Увійди або створи акаунт, щоб зберігати свою музичну колекцію між пристроями.</p><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Пароль<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Мінімум 6 символів"/></label><div className="modal-actions"><button className="primary-btn" onClick={()=>auth("signin")}>Увійти</button><button className="secondary-btn" onClick={()=>auth("signup")}>Реєстрація</button></div></Modal>}
    {modal==="settings" && <Modal title="Налаштування" close={()=>setModal("")}><div className="setting-row"><div><b>Темна тема</b><small>Зручна для вечірнього прослуховування</small></div><button className="secondary-btn" onClick={()=>setDark(!dark)}>{dark?"Увімкнена":"Вимкнена"}</button></div><p className="modal-copy">У наступній версії можна додати власні кольори, фон та оформлення профілю.</p></Modal>}
  </div>;
}

function TrackList({tracks,current,playing,playTrack,liked,toggleLike,playlists,addToPlaylist}) {
  return <div className="track-list">{tracks.map((t,i)=><div className={`track-row ${current?.id===t.id?"is-current":""}`} key={t.id}><span className="track-index">{String(i+1).padStart(2,"0")}</span><button className="track-cover" style={{background:t.color}} onClick={()=>playTrack(t)}>{current?.id===t.id&&playing?<span className="equalizer"><i/><i/><i/></span>:<Play size={17} fill="currentColor"/>}</button><button className="track-info" onClick={()=>playTrack(t)}><b>{t.title}</b><span>{t.artist} <i>·</i> {t.album}</span></button><span className="track-duration">{t.duration}</span><button className={`icon-btn like-btn ${liked.includes(t.id)?"liked":""}`} onClick={()=>toggleLike(t.id)} title="Улюблене"><Heart size={17} fill={liked.includes(t.id)?"currentColor":"none"}/></button><div className="more-wrap"><button className="icon-btn" title="Додати до плейлиста" onClick={()=>{if(playlists[0])addToPlaylist(playlists[0].id,t.id)}}><Plus size={17}/></button></div></div>)}</div>;
}
function Modal({title,close,children}) { return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&close()}><div className="modal"><div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={close}><X size={19}/></button></div>{children}</div></div>; }
function formatTime(s) { return `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,"0")}`; }