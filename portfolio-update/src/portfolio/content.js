/*
  All text and links on the site live here, so you can edit the portfolio
  without touching the layout code.

  Files: put PDFs and images in the public/ folder. A file at
  public/docs/energy/fyp-poster.pdf is linked as "/docs/energy/fyp-poster.pdf".
*/

export const profile = {
  name: 'Adnan Mahmood',
  tagline: 'Materials engineer · electrochemical energy materials, corrosion and process metallurgy',
  summary:
    'BS Metallurgy and Materials Engineering, PIEAS (2026). Research Assistant and Lab Engineer at PIEAS, and research intern at the National Centre of Physics (NCP). I connect synthesis and characterization with electrochemical performance, and I build software tools for the methods I use.',
  email: 'adnanmahmood7788@gmail.com',
  linkedin: 'https://www.linkedin.com/in/adnan--mahmood/',
  photo: '/profile-photo.jpeg', // public/profile-photo.jpeg (replace this file with your picture, same name)
  cv: '/cv/Adnan_Mahmood_CV.pdf', // public/cv/Adnan_Mahmood_CV.pdf
};

export const stats = [
  { value: '2', label: 'Journal papers published' },
  { value: '2', label: 'Manuscripts in preparation' },
  { value: '2nd', label: 'PIEAS FYP competition' },
];

export const currentRole = {
  title: 'Research Assistant & Lab Engineer, PIEAS',
  sub: 'Research intern, National Centre of Physics',
};

// The six research areas ("lenses"); mode picks the animated banner
export const lenses = {
  energy: {
    num: '1', sym: 'Es', mass: '2.10', name: 'Energy storage', hint: 'Supercapacitors, batteries', mode: 'energy',
    anim: 'Two ways a supercapacitor stores charge: a double layer of ions and two layers of water dipoles (left) and fast surface redox on a cobalt-oxide lattice (right)',
    title: 'Electrochemical energy storage',
    pitch: 'Electrode design for supercapacitors and supercapatteries: porous current collectors, spinel oxides, sulfides and carbon hybrids, tested from three-electrode screening to charge-storage kinetics.',
    work: [
      { kind: 'Paper J.1', t: 'Graphene on 3D porous Cu₂O foam', d: '~118 F g⁻¹ at 1 mV s⁻¹, ~90% retention after 4000 cycles, charge-transfer resistance near 10.9 Ω.' },
      { kind: 'FYP', t: 'CuCo₂O₄ / MnCo₂O₄ / ZnS / CNT electrodes on Cu foam', d: 'Seven binary and ternary formulations; adhesion, pore uniformity and collector contact. Second position, PIEAS FYP competition.' },
      { kind: 'Testing', t: 'RuO₂ / GO composite electrodes', d: 'CV, GCD and EIS comparison of conductive-carbon integration (UPR collaboration).' },
      { kind: 'Tool', t: 'CycleSplit', d: 'Web app that splits GCD data into cycles and computes capacitance, efficiency and retention.' },
    ],
    skills: ['CV', 'GCD', 'EIS', 'Rate capability', 'Dunn kinetics', 'Hydrothermal', 'Electrodeposition', 'EPD'],
    contrib: 'I can run electrode synthesis and full electrochemical testing independently, and turn raw cycling data into kinetics and stability analysis quickly.',
  },
  catalysis: {
    num: '2', sym: 'Ec', mass: '2.31', name: 'Electrocatalysis', hint: 'HER, OER, water splitting', mode: 'catalysis',
    anim: 'Water splits at surface sites at the rate the polarization curve sets: more overpotential, more current, more H₂',
    title: 'Electrocatalysis and water splitting',
    pitch: 'Electrode materials for alkaline water splitting, analysed through overpotential, Tafel slope, double-layer capacitance and stability.',
    work: [
      { kind: 'Project', t: 'Binder-gradient high-entropy alloy (Zr/Ta/Nb/Mo)', d: '231 mV OER and 235 mV HER at 10 mA cm⁻² in 1.0 M KOH, related to composition and binder gradient.' },
      { kind: 'Project', t: 'Porous CuS on copper foam', d: 'Sulfide electrodes on 3D collectors for HER and OER.' },
    ],
    skills: ['LSV', 'Tafel analysis', 'Cdl / ECSA', 'Chronoamperometry', 'EIS'],
    contrib: 'I can benchmark catalysts with consistent protocols and connect activity trends to composition and electrode architecture.',
  },
  corrosion: {
    num: '3', sym: 'Cw', mass: '3.04', name: 'Corrosion & welding', hint: 'Weld integrity, protection', mode: 'corrosion',
    anim: 'A deposit shuts out O₂: the covered spot becomes the anode and the open, O₂-rich surface the cathode; electrons flow between them',
    title: 'Corrosion, welding and electrochemical fundamentals',
    pitch: 'Corrosion behaviour of welded joints and the thermodynamics behind it, from polarization testing to Pourbaix analysis.',
    work: [
      { kind: 'Project', t: 'EBW joints of SS, Hastelloy and Inconel', d: 'Tafel and potentiodynamic polarization of dissimilar welds.' },
      { kind: 'Project', t: 'TIG-welded thin SS304L tubes', d: 'Mechanical and corrosion properties after welding.' },
      { kind: 'Teaching', t: 'Lab engineer, MME-429(L) Welding & Corrosion Lab', d: 'Lab manuals, slides and open-ended experiments for RSW, TIG and corrosion.' },
      { kind: 'Tool', t: 'CorroMap', d: 'Web app: Pourbaix diagrams for 7 metals, cathodic protection, galvanic and Pilling–Bedworth checks.', href: 'https://pourbaix-predictor.vercel.app' },
    ],
    skills: ['Potentiodynamic polarization', 'Tafel', 'Pourbaix analysis', 'Weld characterization'],
    contrib: 'I can design and analyse corrosion tests and explain results thermodynamically, which helps link lab data to protection decisions.',
  },
  casting: {
    num: '4', sym: 'Cp', mass: '4.47', name: 'Casting & process', hint: 'Solidification, melt flow', mode: 'casting',
    anim: 'Crystals nucleate on the cold walls and grow inward; the cooling curve shows undercooling, recalescence and the thermal arrest, and the end shows an etched ingot section',
    title: 'Casting and process metallurgy',
    pitch: 'Molten-metal flow and melt preparation: numerical gating design and alloy charge calculation.',
    work: [
      { kind: 'Paper J.2', t: 'Vortex-assisted molten metal flow', d: 'Numerical study of air-aspiration suppression through sprue design (Thermal Science and Engineering Progress, 2026).' },
      { kind: 'Tool', t: 'Non-Ferrous Architect', d: 'Web app that calculates charge weights of base metal and master alloys for a target composition.' },
    ],
    skills: ['Gating design', 'CFD interpretation', 'Alloy charge balance', 'Non-ferrous melting'],
    contrib: 'I can support casting-process studies on both the simulation side and the practical melt-preparation side.',
  },
  char: {
    num: '5', sym: 'Ch', mass: '5.18', name: 'Characterization', hint: 'XRD, SEM, spectroscopy', mode: 'char',
    anim: 'One atom, three probes: watch each process (knock-out, L → K drop, emission, scattering) and the detector that catches the signal',
    title: 'Materials characterization',
    pitch: 'Structure, morphology and composition analysis used to explain performance, not just to describe samples.',
    work: [
      { kind: 'Internship', t: 'National Centre of Physics (current)', d: 'SEM, TEM, XRD, EDX and TGA: principles, sample needs, artifacts and data limits.' },
      { kind: 'Internship', t: 'NILOP: Si₃N₄ thin films', d: 'UV–Vis transmission and the Swanepoel method for refractive index, thickness and band gap.' },
    ],
    skills: ['XRD phase ID', 'SEM / EDX', 'Raman', 'FTIR', 'UV–Vis', 'X’Pert HighScore', 'ImageJ'],
    contrib: 'I can take samples from preparation to interpreted data, and I know where each technique can mislead.',
  },
  comp: {
    num: '6', sym: 'Cd', mass: '6.02', name: 'Computational & data', hint: 'ML, simulation, software', mode: 'comp',
    anim: 'Simulate → learn → screen: atom-scale simulation feeds a neural network that scores every alloy and picks the next one to make',
    title: 'Computational, data and software',
    pitch: 'Data-driven analysis and tools that make electrochemical and metallurgical methods faster and reproducible.',
    work: [
      { kind: 'Project', t: 'ML-assisted prediction of electrochemical performance', d: 'Linear regression, Random Forest and XGBoost on CV, GCD and EIS descriptors.' },
      { kind: 'Tools', t: 'Three live web apps', d: 'CorroMap, CycleSplit and Non-Ferrous Architect, built and deployed with tested calculations.' },
    ],
    skills: ['Python (basic)', 'Supervised regression', 'Web apps', 'Origin', 'Data pipelines'],
    contrib: 'I can automate analysis pipelines and build small tools for a group, so experiments are processed the same way every time.',
  },
};

/*
  Folders. Each item can list files: { label, href }. Put the file in public/docs/<folder>/
  and write its path without "public", e.g. '/docs/energy/fyp-poster.pdf'.
  Items with no files simply show their text.
*/
export const folders = [
  {
    id: 'energy', name: 'Electrochemical energy storage',
    items: [
      { t: '3D porous Cu₂O foam integrated with graphene for supercapacitors', kind: 'Published · J. Energy Storage 2026',
        d: 'Gr–Cu₂O foam electrode by hydrogen-bubble electrodeposition and EPD; ~118 F g⁻¹, ~90% retention after 4000 cycles.',
        files: [
          { label: 'Paper (PDF)', href: '/graphene-paper.pdf' },
          { label: 'DOI', href: 'https://doi.org/10.1016/j.est.2026.120523' },
          { label: 'Project summary', href: '/graphene-project-summary.pdf' },
        ] },
      { t: 'CuCo₂O₄–ZnS–CNT composite electrodes for supercapatteries', kind: 'Final year project',
        d: 'Binary and ternary composites on copper foam; SEM, EDX, XRD, Raman, FTIR, CV, GCD, EIS.', files: [] },
      { t: 'RuO₂ / GO composite electrodes', kind: 'Collaboration', d: 'CV, GCD and EIS comparison of conductive-carbon integration.', files: [] },
      { t: 'CycleSplit', kind: 'Web app', d: 'Splits GCD data into cycles and computes capacitance, efficiency and retention.', files: [] },
    ],
  },
  {
    id: 'catalysis', name: 'Electrocatalysis & water splitting',
    items: [
      { t: 'Binder-gradient Zr/Ta/Nb/Mo high-entropy alloy', kind: 'Project', d: '231 mV OER and 235 mV HER at 10 mA cm⁻² in 1.0 M KOH.', files: [] },
      { t: 'Porous CuS on copper foam for water splitting', kind: 'Project', d: 'Additive-assisted deposition (PVA, PEG, PC) and sulfidation; LSV and Tafel analysis.', files: [] },
    ],
  },
  {
    id: 'corrosion', name: 'Corrosion, welding & fundamentals',
    items: [
      { t: 'EBW corrosion of SS–Hastelloy–Inconel joints', kind: 'Collaboration', d: 'Tafel analysis across beam current, speed and voltage.', files: [] },
      { t: 'TIG welding of thin SS304L tubes', kind: 'Collaboration', d: 'Corrosion testing and NDT of weld integrity.', files: [] },
      { t: 'Cu/Cu²⁺ cell potentials under thermal and pH gradients', kind: 'Fundamentals', d: 'Half-cells with salt bridge; Nernst behaviour vs concentration, pH and temperature.', files: [] },
      { t: 'CorroMap', kind: 'Web app', d: 'Pourbaix diagrams for 7 metals and protection checks.', files: [{ label: 'Open app', href: 'https://pourbaix-predictor.vercel.app' }] },
    ],
  },
  {
    id: 'casting', name: 'Casting & process metallurgy',
    items: [
      { t: 'Vortex-assisted molten metal flow through sprue design', kind: 'Published · Therm. Sci. Eng. Prog. 2026', d: 'ProCAST study of air-aspiration suppression in gravity sand casting.', files: [] },
      { t: 'Non-Ferrous Architect', kind: 'Web app', d: 'Charge-weight calculator for base metal and master alloys.', files: [] },
    ],
  },
  {
    id: 'films', name: 'Thin films & biosensing',
    items: [
      { t: 'Optical characterization of Si₃N₄ thin films (NILOP)', kind: 'Internship', d: 'UV–Vis, PL and ellipsometry; Swanepoel analysis of n, α and band gap.', files: [] },
      { t: 'Co–MgO on nickel foam for biosensing', kind: 'Collaboration', d: 'Electrochemical detection of glucose, dopamine, uric acid, ascorbic acid, ethanol and acetone.', files: [] },
    ],
  },
  {
    id: 'data', name: 'Data-driven materials',
    items: [
      { t: 'ML-assisted prediction of electrochemical performance', kind: 'Project', d: 'Linear regression, Random Forest and XGBoost; current density, Rct, scan rate and loading were most influential.', files: [] },
    ],
  },
  {
    id: 'records', name: 'Certificates & records',
    items: [
      { t: 'IELTS Academic', kind: 'Overall 7.0 · CEFR C1', d: 'L 8.0 · R 6.5 · W 6.0 · S 6.5', files: [] },
      { t: 'Transcript and degree', kind: 'PIEAS 2022–2026', d: 'BS Metallurgy and Materials Engineering.', files: [] },
      { t: 'Awards, workshops and outreach', kind: 'Professional development', d: 'Best Laboratory Research Contribution Award; workshops on nanomaterials and catalysis; STEM outreach.', files: [] },
    ],
  },
];

export const publications = [
  { text: 'B. Yameen et al. (A. Mahmood, co-author), 3D porous cuprous oxide foam integrated with graphene for supercapacitor applications.', journal: 'Journal of Energy Storage', ref: '151, 120523 (2026).', href: 'https://doi.org/10.1016/j.est.2026.120523' },
  // paste the DOI link of this paper into href when you have it
  { text: 'B. Yameen et al. (A. Mahmood, co-author), Vortex-assisted molten metal flow: a numerical investigation of air-aspiration suppression through sprue design.', journal: 'Thermal Science and Engineering Progress', ref: '75, 104742 (2026).', href: '' },
  { text: 'A. Mahmood et al., Spinel phase evolution and electrochemical charge storage in CuCo₂O₄/ZnS/CNT nanohybrids. In preparation.' },
  { text: 'A. Mahmood et al., Electrodeposited copper foam current collectors with improved adhesion and structural stability. In preparation.' },
];

export const experience = [
  { role: 'Research Assistant & Lab Engineer', org: 'PIEAS', when: 'Aug 2026 to present · MME-429(L) Welding & Corrosion Lab' },
  { role: 'Research intern', org: 'National Centre of Physics (NCP)', when: 'Current' },
  { role: 'Final year research project', org: 'National Centre of Physics', when: 'Aug 2025 to 2026' },
  { role: 'Research intern', org: 'National Centre of Physics', when: 'Jul to Aug 2025 · SEM, TEM, XRD, EDX, TGA' },
  { role: 'Research intern', org: 'NILOP', when: 'Jul to Aug 2024 · Si₃N₄ thin films, Swanepoel method' },
];
