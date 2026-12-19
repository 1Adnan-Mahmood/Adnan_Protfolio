import { useEffect, useRef, useState } from 'react';
import SceneEngine from './portfolio/engine.js';
import { profile, stats, currentRole, lenses, folders, publications, experience } from './portfolio/content.js';
import './portfolio/portfolio.css';

function Photo() {
  const [ok, setOk] = useState(true);
  return (
    <div className="photo">
      {ok ? <img src={profile.photo} alt={profile.name} onError={() => setOk(false)} /> : <span>AM</span>}
    </div>
  );
}

export default function AdnanResearchPortfolio() {
  const [lens, setLens] = useState('energy');
  const [open, setOpen] = useState(null);
  const hdrRef = useRef(null);
  const banRef = useRef(null);
  const engRef = useRef(null);

  // start the animations once, and stop them when the page closes
  useEffect(() => {
    const eng = new SceneEngine(hdrRef.current, banRef.current, lenses.energy.mode);
    engRef.current = eng;
    eng.start();
    return () => eng.stop();
  }, []);
  useEffect(() => { if (engRef.current) engRef.current.setLens(lenses[lens].mode); }, [lens]);

  // visit counter and suggestion button (shared widget from CorroMap), added after the header exists
  useEffect(() => {
    if (document.getElementById('am-widget')) return;
    const s = document.createElement('script');
    s.id = 'am-widget';
    s.src = 'https://pourbaix-predictor.vercel.app/widget.js';
    s.defer = true;
    s.dataset.site = 'portfolio';
    s.dataset.title = "Adnan's research portfolio";
    s.dataset.position = 'top';
    s.dataset.target = '#hero-top';
    document.body.appendChild(s);
  }, []);

  const cur = lenses[lens];
  const folder = folders.find((f) => f.id === open);

  return (
    <div className="pf">
      <header className="hero">
        <canvas ref={hdrRef} className="hero-canvas" aria-hidden="true" />
        <div className="hero-inner">
          <Photo />
          <div className="hero-text">
            <div className="hero-top" id="hero-top">
              <h1>{profile.name}</h1>
            </div>
            <p className="tagline">{profile.tagline}</p>
            <p className="summary">{profile.summary}</p>
            <div className="actions">
              <a className="btn btn-solid" href={profile.cv} download>Download CV</a>
              <a className="btn" href={`mailto:${profile.email}`}>Email me</a>
              <a className="btn" href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            </div>
          </div>
        </div>
      </header>

      <main className="main">
        <div className="stats">
          {stats.map((s) => (
            <div key={s.label}><div className="stat-v">{s.value}</div><div className="stat-l">{s.label}</div></div>
          ))}
          <div className="role">
            <div className="role-k"><span className="live dot-green" />Current role</div>
            <div className="role-t">{currentRole.title}</div>
            <div className="role-s">{currentRole.sub}</div>
          </div>
        </div>

        <section className="sec">
          <p className="eyebrow">For visiting researchers</p>
          <h2>What is your research area?</h2>
          <p className="muted">Pick one to see the work, skills and evidence that matter to your field.</p>
          <div className="tiles">
            {Object.entries(lenses).map(([k, l]) => (
              <button key={k} className={'el' + (lens === k ? ' on' : '')} aria-pressed={lens === k} onClick={() => setLens(k)}>
                <span className="el-top"><span>{l.num}</span><span>{l.mass}</span></span>
                <span className="el-sym">{l.sym}</span>
                <span className="el-name">{l.name}</span>
                <span className="el-hint">{l.hint}</span>
              </button>
            ))}
          </div>
          <p className="small muted">Laid out like the periodic table: one element per research area.</p>

          <div className="panel">
            <div className="banner"><canvas ref={banRef} role="img" aria-label={cur.anim} /></div>
            <div className="caption"><span className="live dot-teal" />{cur.anim}</div>
            <div className="panel-body">
              <div className="panel-main">
                <h3>{cur.title}</h3>
                <p className="pitch">{cur.pitch}</p>
                <div className="work">
                  {cur.work.map((w) => (
                    <div className="card" key={w.t}>
                      <span className="chip">{w.kind}</span>
                      <div>
                        <div className="card-t">{w.href ? <a href={w.href} target="_blank" rel="noreferrer">{w.t}</a> : w.t}</div>
                        <div className="card-d">{w.d}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <aside className="panel-side">
                <div>
                  <h4>Skills I bring</h4>
                  <div className="skills">{cur.skills.map((s) => <span key={s}>{s}</span>)}</div>
                </div>
                <div className="contrib"><h4>How I could contribute</h4><p>{cur.contrib}</p></div>
              </aside>
            </div>
          </div>
        </section>

        <section className="sec">
          <h2>All work, by folder</h2>
          <div className="folders">
            {folders.map((f) => (
              <button key={f.id} className={'folder' + (open === f.id ? ' on' : '')} aria-expanded={open === f.id} onClick={() => setOpen(open === f.id ? null : f.id)}>
                <span className="folder-n">{f.name}</span>
                <span className="folder-c">{f.items.length} item{f.items.length > 1 ? 's' : ''}</span>
              </button>
            ))}
          </div>
          {folder && (
            <div className="folder-open">
              <h3>{folder.name}</h3>
              {folder.items.map((it) => (
                <div className="card" key={it.t}>
                  <span className="chip">{it.kind}</span>
                  <div>
                    <div className="card-t">{it.t}</div>
                    <div className="card-d">{it.d}</div>
                    {it.files && it.files.length > 0 && (
                      <div className="files">{it.files.map((fl) => <a key={fl.href} href={fl.href} target="_blank" rel="noreferrer">{fl.label} ↗</a>)}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="sec two">
          <div className="box">
            <h2>Publications</h2>
            <ol className="pubs">
              {publications.map((p) => (
                <li key={p.text}>{p.text} {p.journal && <i>{p.journal}</i>} {p.ref} {p.href && <a href={p.href} target="_blank" rel="noreferrer">DOI</a>}</li>
              ))}
            </ol>
          </div>
          <div className="box">
            <h2>Experience</h2>
            <div className="exp">
              {experience.map((e) => (
                <div key={e.role + e.when}><b>{e.role}</b>, {e.org}<div className="muted">{e.when}</div></div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="foot-in">
          <span>{profile.name} · <a href={`mailto:${profile.email}`}>{profile.email}</a></span>
          <span className="muted-light">Animations are teaching sketches; numbers marked illustrative are not measured data.</span>
        </div>
      </footer>
    </div>
  );
}
