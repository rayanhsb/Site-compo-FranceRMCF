/* =========================================================================
   Montage Photo Real Madrid – Version corrigée
   - Correction: fichier complet (plus d'erreur JS bloquante)
   - Sélection des joueurs 100% fonctionnelle
   - Chargement robuste, UI moderne, toasts, progression
========================================================================= */

class PhotoMontage {
  constructor() {
    // DOM
    this.canvas = document.getElementById('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.statusEl = document.getElementById('status');
    this.downloadBtn = document.getElementById('downloadBtn');
    this.refreshBtn = document.getElementById('refreshBtn');
    this.layersList = document.getElementById('layersList');
    this.customTextInput = document.getElementById('customText');
    this.progressBar = document.getElementById('progressBar');
    this.toastWrap = document.getElementById('toasts');
    this.zoomRange = document.getElementById('zoomRange');

    // Canvas base
    this.canvas.width = 3240;
    this.canvas.height = 4050;

    // État
    this.selectedFormation = '4-3-3';
    this.layers = [];              // [{name, x,y, enabled, imageNumber}]
    this.imageData = [];           // [{number, playerName, image}]
    this.imageMap = new Map();     // number -> {playerName, image}
    this.backgroundImage = null;
    this.imagesLoaded = 0;
    this.totalImages = 0;

    // Assets
    this.backgroundImageUrl = 'https://i.ibb.co/mCQygcsf/compo26-2.jpg';

    this.overlayImageUrls = [
      'https://i.postimg.cc/nzdSqCH7/img1.png',
      'https://i.postimg.cc/ZnC7H4RQ/img2.png',
      'https://i.postimg.cc/d3pWSpZV/img3.png',
      'https://i.postimg.cc/SNY1zSH2/img4.png',
      'https://i.postimg.cc/SQvts21b/img5.png',
      'https://i.postimg.cc/HkGZ0GCS/img6.png',
      'https://i.postimg.cc/W1M9X9Ns/img7.png',
      'https://i.postimg.cc/KYx0VnjB/img8.png',
      'https://i.postimg.cc/q7w1dz6Y/img9.png',
      'https://i.postimg.cc/W34XpTM4/img10.png',
      'https://i.postimg.cc/MTrtvNDm/img11.png',
      'https://i.postimg.cc/C5B7D7rT/img12.png',
      'https://i.postimg.cc/3NsBZGzy/img13.png',
      'https://i.postimg.cc/WpdcXPQj/img14.png',
      'https://i.postimg.cc/dQgPfxYC/img15.png',
      'https://i.postimg.cc/c4YyGBxb/img16.png',
      'https://i.postimg.cc/52qh69F5/img17.png',
      'https://i.postimg.cc/gJrQSvt4/img18.png',
      'https://i.postimg.cc/8533qjqG/img19.png',
      'https://i.postimg.cc/MHQ4xzSQ/img20.png',
      'https://i.postimg.cc/y6g20yZ8/img21.png',
      'https://i.postimg.cc/ZYG2Hv8F/img22.png',
      'https://i.postimg.cc/HsbKhW3G/img23.png',

      // <-- Ajout des 3 nouveaux joueurs ici (ils seront ajoutés à la fin)
      'https://i.ibb.co/HDcS74Mb/18.png',   // CARRERAS
      'https://i.ibb.co/zhqBw5Zq/30.png',   // MASTANTUONO
      'https://i.ibb.co/C5YSsYk4/10.png'    // ENDRICK
    ];

    this.playerNames = [
      'ALABA', 'ARDA', 'ASENCIO', 'BELLINGHAM', 'BRAHIM',
      'CAMAVINGA', 'CARVAJAL', 'CEBALLOS', 'COURTOIS', 'FRAN GARCIA',
      'GONZALO', 'HUIJSEN', 'LUNIN', 'MARIO MARTIN', 'MBAPPE',
      'MILITAO', 'RODRYGO', 'RUDIGER', 'TCHOUAMENI', 'TRENT',
      'VALVERDE', 'VAZQUEZ', 'VINICIUS',

      // <-- Les nouveaux noms dans le même ordre que les URLs ajoutées ci-dessus
      'CARRERAS',      // nouvel index: overlayImageUrls.length - 2 (suivant l'ancien count)
      'MASTANTUONO',
      'ENDRICK'
    ];

    // Formations: 11 postes avec coordonnées
    this.formations = {
      '4-3-3': {
        names: ['G','DD','DC1','DC2','DG','MDC','MC1','MC2','AG','BU','AD'],
        positions: [
          {x: 1250, y: 3100},
          {x: 2450, y: 2150},
          {x: 1700, y: 2350},
          {x:  800, y: 2350},
          {x:  100, y: 2150},
          {x: 1250, y: 1600},
          {x:  700, y: 1550},
          {x: 1800, y: 1550},
          {x:  150, y: 1000},
          {x: 1250, y:  800},
          {x: 2300, y: 1050}
        ]
      },
      '4-4-2': {
        names: ['G','DD','DC1','DC2','DG','MDC','MC1','MC2','MOC','AG','AD'],
        positions: [
          {x: 1255, y: 3000},
          {x: 2450, y: 2150},
          {x: 1800, y: 2580},
          {x:  700, y: 2580},
          {x:  100, y: 2150},
          {x: 1225, y: 1850},
          {x: 1800, y: 1600},
          {x:  650, y: 1600},
          {x: 1225, y: 1050},
          {x: 1800, y:  810},
          {x:  650, y:  810}
        ]
      }
    };

    // Démarrage
    this.init();
  }

  async init() {
    this.updateStatus('Chargement des polices…');
    await this.loadGoogleFonts();

    this.bindEvents();
    this.initializeLayers();
    await this.loadImages();  // met à jour la barre de progression
    this.drawComposite();
    this.toast('Prêt !', 'success');

    // Debug de confort
    window.montage = this;
    console.log('🚀 PhotoMontage initialisé');
  }

  async loadGoogleFonts() {
    try {
      await document.fonts.ready;
      await document.fonts.load('100px "Michroma"');
      this.updateStatus('Polices chargées.');
    } catch (e) {
      console.warn('Erreur de police:', e);
      this.updateStatus('Police par défaut utilisée.');
    }
  }

  bindEvents() {
    this.downloadBtn.addEventListener('click', () => this.downloadImage());
    this.refreshBtn.addEventListener('click', () => this.drawComposite());

    // Formation
    document.querySelectorAll('input[name="formation"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        this.selectedFormation = e.target.value;
        this.initializeLayers(true); // conserve les joueurs
        this.drawComposite();
        this.toast(`Formation ${this.selectedFormation} appliquée`, 'success');
      });
    });

    // Texte personnalisé (debounce)
    let t;
    this.customTextInput.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => this.drawComposite(), 150);
    });

    // Zoom
    if (this.zoomRange) {
      this.zoomRange.addEventListener('input', (e) => {
        const z = Number(e.target.value || 1);
        this.canvas.style.width = `${z * 100}%`;
      });
    }

    // Thème manuel (optionnel si présent dans le HTML)
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
      themeToggle.addEventListener('click', () => {
        document.documentElement.classList.toggle('force-light');
        document.documentElement.classList.toggle('force-dark');
      });
    }
  }

  initializeLayers(keepPlayers = false) {
    const f = this.formations[this.selectedFormation];
    // XI par défaut (indices 1-based dans overlayImageUrls)
    const defaultXI = [9,7,18,16,10,19,21,6,23,15,17];

    this.layers = f.names.map((name, i) => ({
      name,
      x: f.positions[i].x,
      y: f.positions[i].y,
      enabled: true,
      imageNumber: keepPlayers && this.layers[i] ? this.layers[i].imageNumber : (defaultXI[i] || (i+1))
    }));

    this.renderLayersUI();
  }

  renderLayersUI() {
    this.layersList.innerHTML = '';
    const frag = document.createDocumentFragment();

    this.layers.forEach((layer, idx) => {
      const item = document.createElement('div');
      item.className = 'layer-item';

      // Header
      const head = document.createElement('div');
      head.className = 'layer-head';

      const role = document.createElement('div');
      role.className = 'layer-role';
      role.textContent = layer.name;

      const sw = document.createElement('label');
      sw.className = 'switch';
      sw.innerHTML = `
        <input type="checkbox" ${layer.enabled ? 'checked' : ''} aria-label="Activer ${layer.name}" />
        <span class="track"></span>
        <span class="thumb"></span>
      `;
      sw.querySelector('input').addEventListener('change', (e) => {
        this.layers[idx].enabled = e.target.checked;
        this.drawComposite();
      });

      head.append(role, sw);

      // Select joueur
      const select = document.createElement('select');
      this.playerNames.forEach((pname, i) => {
        const opt = document.createElement('option');
        opt.value = String(i + 1);
        opt.textContent = `${i + 1}. ${pname}`;
        if (i + 1 === layer.imageNumber) opt.selected = true;
        select.appendChild(opt);
      });
      select.addEventListener('change', (e) => {
        const val = Number(e.target.value);
        this.layers[idx].imageNumber = val;
        this.drawComposite();
        console.log(`✅ Poste ${layer.name} → ${this.getPlayerName(val)} (#${val})`);
      });

      item.append(head, select);
      frag.appendChild(item);
    });

    this.layersList.appendChild(frag);
  }

  async loadImages() {
    // +1 pour le fond
    this.totalImages = this.overlayImageUrls.length + 1;
    this.imagesLoaded = 0;

    const tick = () => {
      this.imagesLoaded++;
      const pct = Math.round((this.imagesLoaded / this.totalImages) * 100);
      if (this.progressBar) this.progressBar.style.width = pct + '%';
      this.updateStatus(`Chargement: ${this.imagesLoaded}/${this.totalImages}`);
    };

    // Fond
    try {
      this.backgroundImage = await this.loadOneImage(this.backgroundImageUrl);
    } catch {
      this.backgroundImage = null;
      this.toast('Erreur chargement du fond', 'error');
    }
    tick();

    // Joueurs
    this.imageData = [];
    this.imageMap.clear();

    const promises = this.overlayImageUrls.map((url, i) =>
      this.loadOneImage(url)
        .then(img => {
          const entry = { number: i + 1, playerName: this.playerNames[i] || `Image ${i+1}`, image: img };
          this.imageData.push(entry);
          this.imageMap.set(entry.number, entry);
          tick();
        })
        .catch((err) => {
          console.warn(`❌ Erreur image ${i+1} (${this.playerNames[i]}):`, err);
          const entry = { number: i + 1, playerName: this.playerNames[i] || `Image ${i+1}`, image: null };
          this.imageData.push(entry);
          this.imageMap.set(entry.number, entry);
          tick();
        })
    );

    await Promise.all(promises);
    this.updateStatus('Toutes les images sont traitées.');
  }

  loadOneImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous'; // nécessaire pour toDataURL
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  getPlayerName(imageNumber) {
    return this.playerNames[imageNumber - 1] || `Image ${imageNumber}`;
  }

  drawBackground() {
    if (!this.backgroundImage) return;
    this.ctx.drawImage(this.backgroundImage, 0, 0, this.canvas.width, this.canvas.height);
  }

  drawPlayers() {
    // Dessin des calques actifs
    const active = this.layers.filter(l => l.enabled);
    for (const layer of active) {
      const data = this.imageMap.get(layer.imageNumber);
      if (data && data.image) {
        // Dessin brut aux coordonnées fournies
        this.ctx.drawImage(data.image, layer.x, layer.y);
      } else {
        // feedback console si image absente
        console.warn(`Image manquante pour ${layer.name} (#${layer.imageNumber} – ${this.getPlayerName(layer.imageNumber)})`);
      }
    }
  }

  drawCustomText() {
    const customText = (this.customTextInput?.value || '').trim();
    if (!customText) return;

    const fullText = `Real Madrid VS ${customText}`;
    this.ctx.save();

    this.ctx.font = '100px Michroma, Arial, sans-serif';
    this.ctx.fillStyle = '#bade9b';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';

    const maxWidth = this.canvas.width * 0.9;
    const words = fullText.split(' ');
    const lines = [];
    let line = '';

    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      const width = this.ctx.measureText(test).width;
      if (width < maxWidth) {
        line = test;
      } else {
        if (line) lines.push(line);
        line = w;
      }
    }
    if (line) lines.push(line);

    const baseY = 770;
    const lineHeight = 110;
    lines.forEach((l, i) => {
      this.ctx.fillText(l, this.canvas.width / 2, baseY + i * lineHeight);
    });

    this.ctx.restore();
  }

  drawComposite() {
    // Efface
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Dessin
    this.drawBackground();
    this.drawPlayers();
    this.drawCustomText();

    const count = this.layers.filter(l => l.enabled).length;
    const players = this.layers.filter(l => l.enabled).map(l => this.getPlayerName(l.imageNumber));
    this.updateStatus(`${count} joueurs actifs – formation ${this.selectedFormation}`);
    console.log(`Composite: ${count} calques actifs (${players.join(', ')}) [${this.selectedFormation}]`);
  }

  downloadImage() {
    if (!this.backgroundImage) {
      this.toast('Le fond n’est pas encore chargé.', 'error');
      return;
    }

    const activeCount = this.layers.filter(l => l.enabled).length;
    const customText = (this.customTextInput?.value || 'Equipe').replace(/\s+/g, '-');
    const file = `Madrid-vs-${customText}-${this.selectedFormation}-${activeCount}joueurs.jpg`;

    const link = document.createElement('a');
    link.download = file;
    link.href = this.canvas.toDataURL('image/jpeg', 0.9);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    this.toast(`Image téléchargée: ${file}`, 'success');
  }

  // UI helpers
  updateStatus(message) {
    if (this.statusEl) this.statusEl.textContent = message;
  }

  toast(message, type = 'success', timeout = 2500) {
    if (!this.toastWrap) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    this.toastWrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }, timeout);
  }

  // Outil debug
  diagnostic() {
    return {
      formation: this.selectedFormation,
      layers: this.layers.map(l => ({ ...l })),
      loaded: `${this.imagesLoaded}/${this.totalImages}`,
      missingImages: this.imageData.filter(d => !d.image).map(d => d.number),
    };
  }
}

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
  new PhotoMontage();
});
