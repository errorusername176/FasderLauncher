import { useEffect, useMemo, useState } from "react";
import {
  Activity, Box, ChevronDown, CircleUserRound, Compass, Download,
  Gamepad2, HardDrive, Layers3, Search, Settings, ShieldCheck,
  Sparkles, Terminal, X, FolderOpen, RefreshCw, Package
} from "lucide-react";

type Mod = {
  project_id: string;
  title: string;
  description: string;
  author: string;
  downloads: number;
  icon_url?: string;
  categories?: string[];
};

const categories = ["Все", "Оптимизация", "Графика", "Интерфейс", "Приключения"];

export default function App() {
  const [page, setPage] = useState("Главная");
  const [version, setVersion] = useState("1.21.4");
  const [query, setQuery] = useState("");
  const [mods, setMods] = useState<Mod[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("Все");
  const [installed, setInstalled] = useState<string[]>([]);
  const [showVersions, setShowVersions] = useState(false);
  const [notice, setNotice] = useState("Готов к запуску");
  const [ram, setRam] = useState("4");
  type Instance = { id: string; name: string; path: string; source: string; versions: string[]; mods: string[]; modCount: number; resourcepacks: string[]; shaderpacks: string[]; configCount: number; invalid?: boolean };
  const [instances, setInstances] = useState<Instance[]>([]);
  const [scanBusy, setScanBusy] = useState(false);
  const [scanError, setScanError] = useState("");
  const [selectedInstance, setSelectedInstance] = useState<string>("");
  type LocalProfile = { id: string; name: string };
  const [profiles, setProfiles] = useState<LocalProfile[]>(() => {
    try {
      const saved = localStorage.getItem("fasder-profiles-v1");
      return saved ? JSON.parse(saved) as LocalProfile[] : [{ id: "default", name: "Игрок" }];
    } catch { return [{ id: "default", name: "Игрок" }]; }
  });
  const [activeProfileId, setActiveProfileId] = useState(() => localStorage.getItem("fasder-active-profile-v1") || "default");
  const [profileDialog, setProfileDialog] = useState(false);
  const [newProfileName, setNewProfileName] = useState("");
  const activeProfile = profiles.find(profile => profile.id === activeProfileId) ?? profiles[0];

  useEffect(() => {
    localStorage.setItem("fasder-profiles-v1", JSON.stringify(profiles));
    if (profiles.length && !profiles.some(profile => profile.id === activeProfileId)) {
      setActiveProfileId(profiles[0].id);
    }
  }, [profiles, activeProfileId]);

  useEffect(() => {
    localStorage.setItem("fasder-active-profile-v1", activeProfileId);
  }, [activeProfileId]);

  function addProfile() {
    const name = newProfileName.trim().slice(0, 24);
    if (!name || profiles.length >= 8) return;
    const profile = { id: crypto.randomUUID(), name };
    setProfiles(prev => [...prev, profile]);
    setActiveProfileId(profile.id);
    setNewProfileName("");
    setNotice(`Профиль «${name}» создан`);
  }

  function removeProfile(id: string) {
    if (profiles.length <= 1) return;
    const next = profiles.filter(profile => profile.id !== id);
    setProfiles(next);
    if (activeProfileId === id) setActiveProfileId(next[0].id);
  }

  const nav = [
    { label: "Главная", icon: Gamepad2 },
    { label: "Моды", icon: Layers3 },
    { label: "Сборки", icon: Box },\n    { label: "Библиотека", icon: HardDrive },
    { label: "Настройки", icon: Settings }
  ];

  async function scanInstances() {
    if (!window.fasder) {
      setScanError("Сканирование папок доступно в настольной версии Fasder, запущенной через Electron.");
      return;
    }
    setScanBusy(true); setScanError("");
    try {
      const found = await window.fasder.scanInstances();
      setInstances(found);
      setNotice(`Найдено сборок: ${found.length}`);
    } catch { setScanError("Не удалось просканировать папки. Проверь разрешения Windows."); }
    finally { setScanBusy(false); }
  }

  async function chooseInstance() {
    if (!window.fasder) { setScanError("Выбор папки доступен в настольной версии Fasder."); return; }
    try {
      const picked = await window.fasder.chooseInstance();
      if (!picked) return;
      if (picked.invalid) { setScanError("В выбранной папке не найдена структура Minecraft (.minecraft, versions, mods или assets)."); return; }
      setInstances(prev => prev.some(x => x.path === picked.path) ? prev : [...prev, picked]);
      setSelectedInstance(picked.path);
      setNotice(`Добавлена сборка «${picked.name}»`);
    } catch { setScanError("Не удалось открыть выбранную папку."); }
  }

  async function searchMods(search = query) {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        query: search,
        facets: JSON.stringify([[`versions:${version}`]]),
        limit: "24",
        index: "relevance"
      });
      const response = await fetch(`https://api.modrinth.com/v2/search?${params}`);
      if (!response.ok) throw new Error(`Modrinth ответил с кодом ${response.status}`);
      const data = await response.json();
      setMods(data.hits ?? []);
    } catch (e) {
      setError("Не удалось загрузить каталог. Проверь подключение к интернету и попробуй ещё раз.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (page === "Моды") searchMods("");
  }, [page, version]);

  const visibleMods = useMemo(() => {
    if (category === "Все") return mods;
    const map: Record<string, string[]> = {
      "Оптимизация": ["technology", "utility"],
      "Графика": ["decoration", "graphics"],
      "Интерфейс": ["utility"],
      "Приключения": ["adventure", "worldgen"]
    };
    return mods.filter(m => (m.categories ?? []).some(c => map[category]?.includes(c)));
  }, [mods, category]);

  function installMod(mod: Mod) {
    setInstalled(prev => prev.includes(mod.project_id) ? prev : [...prev, mod.project_id]);
    setNotice(`«${mod.title}» добавлен в список установки`);
    // This prototype intentionally does not download or place game files.
    // A real installer needs a selected game instance and dependency resolver.
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Sparkles size={21}/></div>
          <div><b>FASDER</b><span>LAUNCHER</span></div>
        </div>
        <button className="profile" onClick={() => setProfileDialog(true)} style={{ width: "100%", color: "inherit", textAlign: "left", cursor: "pointer" }}>
          <div className="avatar"><CircleUserRound size={25}/></div>
          <div className="profile-copy"><b>{activeProfile?.name ?? "Игрок"}</b><span>Локальный профиль</span></div>
          <ChevronDown size={15}/>
        </button>
        <div className="nav-caption">МЕНЮ</div>
        <nav>
          {nav.map(item => {
            const Icon = item.icon;
            return <button key={item.label} className={`nav-item ${page === item.label ? "active" : ""}`} onClick={() => setPage(item.label)}>
              <Icon size={18}/><span>{item.label}</span>{page === item.label && <i/>}
            </button>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="status-card">
            <div className="status-icon"><Activity size={17}/></div>
            <div><b>Система готова</b><span>Все компоненты доступны</span></div>
          </div>
          <div className="sidebar-foot"><span>FASDER 0.1.0</span><span>PREVIEW</span></div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="crumb"><span>FASDER</span><b>/</b>{page}</div>
          <div className="top-actions">
            <span className="build-tag"><span/> JAVA EDITION</span>
            <button className="icon-btn" title="Управление профилями" onClick={() => setProfileDialog(true)}><CircleUserRound size={19}/></button>
          </div>
        </header>

        {page === "Главная" && <section className="home-page">
          <div className="hero">
            <div className="hero-glow"/>
            <div className="hero-content">
              <div className="eyebrow"><span className="eyebrow-line"/> YOUR GAME. YOUR RULES.</div>
              <h1>ИГРАЙ<br/><em>ПО-СВОЕМУ.</em></h1>
              <p>Твой Minecraft. Твои правила. Всё необходимое<br/>для игры — в одном месте.</p>
              <div className="hero-buttons">
                <button className="primary-btn" onClick={() => setNotice("Для запуска потребуется подключить официальный аккаунт и игровой backend.")}>
                  <Gamepad2 size={18}/> ЗАПУСТИТЬ ИГРУ <span>→</span>
                </button>
                <button className="secondary-btn" onClick={() => setPage("Моды")}><Compass size={17}/> КАТАЛОГ МОДОВ</button>
              </div>
            </div>
            <div className="hero-art">
              <div className="orbit orbit-one"/><div className="orbit orbit-two"/>
              <div className="cube"><div className="cube-top"/><div className="cube-front"/><div className="cube-side"/></div>
              <div className="art-label"><span/> MINECRAFT JAVA</div>
              <div className="art-version">01 / 21</div>
            </div>
            <div className="hero-bottom"><span>01 — НАЧНИ СВОЁ ПРИКЛЮЧЕНИЕ</span><span>FASDER COMMUNITY</span></div>
          </div>

          <div className="section-head"><div><div className="eyebrow">БЫСТРЫЙ ДОСТУП</div><h2>ТВОЯ ИГРА</h2></div><span className="muted">УПРАВЛЯЙ СВОИМ MINECRAFT</span></div>
          <div className="quick-grid">
            <button className="quick-card" onClick={() => setPage("Моды")}><div className="quick-icon purple"><Layers3/></div><b>Каталог модов</b><span>Найди дополнения для игры</span><i>↗</i></button>
            <button className="quick-card" onClick={() => setPage("Сборки")}><div className="quick-icon blue"><Box/></div><b>Мои сборки</b><span>Организуй игровые профили</span><i>↗</i></button>
            <button className="quick-card" onClick={() => setPage("Настройки")}><div className="quick-icon pink"><Settings/></div><b>Настройки</b><span>Настрой запуск под себя</span><i>↗</i></button>
          </div>
        </section>}

        {page === "Моды" && <section className="content-page">
          <div className="page-title"><div><div className="eyebrow">DISCOVER / MODRINTH</div><h1>КАТАЛОГ <em>МОДОВ</em></h1><p>Открывай новые возможности Minecraft.</p></div><div className="source-pill"><span/> MODRINTH API</div></div>
          <div className="search-row">
            <div className="search-box"><Search size={18}/><input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === "Enter" && searchMods()} placeholder="Поиск модов, шейдеров, ресурсов..."/>{query && <button onClick={() => setQuery("")}><X size={15}/></button>}</div>
            <button className="primary-btn search-btn" onClick={() => searchMods()}>НАЙТИ <Search size={16}/></button>
          </div>
          <div className="filter-row">
            <div className="chips">{categories.map(c => <button key={c} className={category === c ? "chip selected" : "chip"} onClick={() => setCategory(c)}>{c}</button>)}</div>
            <div className="version-mini">ВЕРСИЯ <b>{version}</b></div>
          </div>
          {loading && <div className="empty"><div className="loader"/><b>Загружаем каталог...</b></div>}
          {error && <div className="error-box">{error}</div>}
          {!loading && !error && <div className="mod-grid">
            {visibleMods.map(mod => <article className="mod-card" key={mod.project_id}>
              <div className="mod-top">
                {mod.icon_url ? <img src={mod.icon_url} alt="" className="mod-icon"/> : <div className="mod-icon fallback"><Layers3/></div>}
                <div className="mod-title"><b>{mod.title}</b><span>от {mod.author}</span></div>
                <span className="mod-source">MR</span>
              </div>
              <p>{mod.description}</p>
              <div className="mod-bottom"><span><Download size={13}/> {Intl.NumberFormat("ru-RU", { notation: "compact" }).format(mod.downloads)}</span>
                <button className={installed.includes(mod.project_id) ? "installed-btn" : "install-btn"} onClick={() => installMod(mod)}>
                  {installed.includes(mod.project_id) ? "В СПИСКЕ ✓" : "ДОБАВИТЬ +"}
                </button>
              </div>
            </article>)}
          </div>}
          {!loading && !error && visibleMods.length === 0 && <div className="empty"><Search size={25}/><b>Ничего не найдено</b><span>Попробуй изменить запрос или категорию.</span></div>}
          <div className="catalog-note"><ShieldCheck size={15}/> Каталог получает метаданные из публичного API Modrinth. Кнопка «Добавить» пока формирует список выбранных модов, но ещё не устанавливает файлы в игру.</div>
        </section>}

        {page === "Сборки" && <section className="content-page">
          <div className="page-title"><div><div className="eyebrow">YOUR LIBRARY</div><h1>МОИ <em>СБОРКИ</em></h1><p>Отдельные игровые профили и конфигурации.</p></div></div>
          <div className="empty large-empty"><Box size={32}/><b>Пока нет сборок</b><span>Создание изолированных игровых профилей появится в следующем этапе.</span><button className="secondary-btn" onClick={() => setPage("Моды")}>ОТКРЫТЬ КАТАЛОГ</button></div>
        </section>}

        {page === "Библиотека" && <section className="content-page">
          <div className="page-title"><div><div className="eyebrow">LOCAL DISCOVERY</div><h1>БИБЛИОТЕКА <em>СБОРОК</em></h1><p>Поиск локальных игровых папок и импорт их в общую библиотеку.</p></div></div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18 }}>
            <button className="primary-btn" onClick={scanInstances} disabled={scanBusy}><RefreshCw size={16}/> {scanBusy ? "СКАНИРУЕМ..." : "НАЙТИ АВТОМАТИЧЕСКИ"}</button>
            <button className="secondary-btn" onClick={chooseInstance}><FolderOpen size={16}/> ВЫБРАТЬ ПАПКУ</button>
          </div>
          <div className="catalog-note"><ShieldCheck size={15}/> Fasder только читает информацию о сборках. Оригинальные файлы не перемещаются и не изменяются. Поддерживаются стандартная .minecraft и типовые папки PrismLauncher/MultiMC; другие лаунчеры можно добавить вручную, если их папка содержит файлы Minecraft.</div>
          {scanError && <div className="error-box">{scanError}</div>}
          {instances.length === 0 && <div className="empty large-empty"><HardDrive size={32}/><b>Сборки ещё не найдены</b><span>Нажми «Найти автоматически» или укажи папку сборки вручную.</span></div>}
          <div className="mod-grid">
            {instances.map(item => <article className="mod-card" key={item.path} style={{ borderColor: selectedInstance === item.path ? "#a855f7" : undefined }}>
              <div className="mod-top"><div className="mod-icon fallback"><Package/></div><div className="mod-title"><b>{item.name}</b><span>{item.source}</span></div><span className="mod-source">LOCAL</span></div>
              <p style={{ overflowWrap: "anywhere" }}>{item.path}</p>
              <div style={{ color: "#b8adc8", fontSize: 11, lineHeight: 1.8 }}>
                Версии: {item.versions.length ? item.versions.slice(0, 5).join(", ") : "не обнаружены"}<br/>
                Модов: {item.modCount} · Ресурспаков: {item.resourcepacks.length} · Шейдерпаков: {item.shaderpacks.length}
              </div>
              <div className="mod-bottom"><span><HardDrive size={13}/> Найдена локально</span><button className="install-btn" onClick={() => { setSelectedInstance(item.path); setNotice(`Выбрана сборка «${item.name}»`); }}>ВЫБРАТЬ</button></div>
            </article>)}
          </div>
        </section>}

        {page === "Настройки" && <section className="content-page">
          <div className="page-title"><div><div className="eyebrow">CONFIGURATION</div><h1>НАСТРОЙКИ</h1><p>Параметры будущего запуска Minecraft.</p></div></div>
          <div className="settings-panel">
            <div className="setting-row"><div><b>Версия Minecraft</b><span>Выбери версию для игрового профиля.</span></div>
              <div className="select-wrap"><select value={version} onChange={e => setVersion(e.target.value)}>{["1.8.9","1.12.2","1.16.5","1.18.2","1.19.4","1.20.1","1.20.4","1.21.1","1.21.4"].map(v => <option key={v}>{v}</option>)}</select><ChevronDown size={15}/></div>
            </div>
            <div className="setting-row"><div><b>Выделенная RAM</b><span>Значение для будущего игрового процесса.</span></div>
              <div className="select-wrap"><select value={ram} onChange={e => setRam(e.target.value)}>{["2","3","4","6","8","12","16"].map(v => <option value={v} key={v}>{v} ГБ</option>)}</select><ChevronDown size={15}/></div>
            </div>
            <div className="setting-row"><div><b>Авторизация</b><span>Для реального запуска нужна поддерживаемая официальная авторизация.</span></div><span className="pending-pill">НЕ ПОДКЛЮЧЕНА</span></div>
            <div className="setting-row"><div><b>Путь к игре</b><span>Папка .minecraft будет настраиваться отдельно.</span></div><span className="pending-pill">НЕ ЗАДАН</span></div>
          </div>
        </section>}

        {profileDialog && <div role="dialog" aria-modal="true" aria-label="Профили пользователей" onMouseDown={e => { if (e.target === e.currentTarget) setProfileDialog(false); }} style={{ position: "fixed", inset: 0, zIndex: 20, background: "#05030acc", display: "grid", placeItems: "center", padding: 20 }}>
          <div style={{ width: "min(440px, 100%)", background: "#151020", border: "1px solid #a855f755", borderRadius: 16, padding: 24, boxShadow: "0 20px 80px #000b" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <div><div className="eyebrow">ACCOUNT / LOCAL</div><h2 style={{ margin: "8px 0", fontSize: 22 }}>ПРОФИЛИ</h2></div>
              <button className="icon-btn" onClick={() => setProfileDialog(false)} aria-label="Закрыть"><X size={18}/></button>
            </div>
            <p style={{ color: "#948ba0", fontSize: 11, marginBottom: 18 }}>Создавай отдельные локальные профили лаунчера и переключайся между ними.</p>
            <div style={{ display: "grid", gap: 8, maxHeight: 260, overflowY: "auto" }}>
              {profiles.map(profile => <div key={profile.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: 11, borderRadius: 9, border: profile.id === activeProfileId ? "1px solid #a855f788" : "1px solid #ffffff15", background: profile.id === activeProfileId ? "#9333ea20" : "#ffffff05" }}>
                <div className="avatar"><CircleUserRound size={20}/></div>
                <div style={{ flex: 1, fontSize: 12, fontWeight: 700 }}>{profile.name}<div style={{ color: "#8f879b", fontSize: 9, fontWeight: 400, marginTop: 4 }}>{profile.id === activeProfileId ? "Активный профиль" : "Локальный профиль"}</div></div>
                {profile.id !== activeProfileId && <button className="secondary-btn" style={{ height: 32, padding: "0 10px", fontSize: 8 }} onClick={() => { setActiveProfileId(profile.id); setNotice(`Выбран профиль «${profile.name}»`); }}>ВЫБРАТЬ</button>}
                {profiles.length > 1 && <button className="icon-btn" style={{ width: 30, height: 30 }} title="Удалить профиль" onClick={() => removeProfile(profile.id)}><X size={14}/></button>}
              </div>)}
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
              <input value={newProfileName} onChange={e => setNewProfileName(e.target.value)} onKeyDown={e => e.key === "Enter" && addProfile()} maxLength={24} placeholder="Название нового профиля" style={{ flex: 1, minWidth: 0, background: "#0d0a15", border: "1px solid #ffffff20", color: "white", borderRadius: 8, padding: "0 12px", fontSize: 11, outline: "none" }}/>
              <button className="primary-btn" style={{ height: 40, padding: "0 13px" }} disabled={!newProfileName.trim() || profiles.length >= 8} onClick={addProfile}>СОЗДАТЬ</button>
            </div>
            <div style={{ color: "#756b81", fontSize: 9, marginTop: 12 }}>До 8 профилей. Данные хранятся локально в этом приложении; Microsoft-аккаунт пока не подключён.</div>
          </div>
        </div>}

        <footer className="footer"><span>© 2025 FASDER LAUNCHER</span><span><i/> {notice}</span><span>MADE FOR JAVA EDITION</span></footer>
      </main>
    </div>
  );
}
