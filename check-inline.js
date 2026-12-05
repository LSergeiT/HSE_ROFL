(() => {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


      // Saved detection frames supplied by the project team.
      const detectionShots = [null,
        {src:'assets/detection-west.webp', label:'Западный сектор'},
        {src:'assets/detection-east.webp', label:'Восточный сектор'},
        {src:'assets/detection-surroundings.webp', label:'Окрестности'}
      ];
      const kihotCaption = document.getElementById('kihotCaption');
      const kihotImage = document.getElementById('kihotImage');
      const kihotButtons = document.querySelectorAll('[data-kihot-view]');
      kihotButtons.forEach(button => button.addEventListener('click', () => {
        const shot = detectionShots[Number(button.dataset.kihotView)];
        if (!shot) return;
        kihotImage.src = shot.src;
        kihotImage.alt = `${shot.label}: кадр с выделенными растениями борщевика`;
        kihotButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        kihotCaption.textContent = `${shot.label}. Синие рамки и оценки уверенности сохранены с исходного кадра.`;
      }));

      // Sticky navigation and mobile menu.
      const menuToggle = document.getElementById('menuToggle');
      const nav = document.getElementById('siteNav');
      const closeMenu = () => {
        nav?.classList.remove('open');
        menuToggle?.setAttribute('aria-expanded', 'false');
        menuToggle?.setAttribute('aria-label', 'Открыть меню');
        if (menuToggle) menuToggle.innerHTML = '<svg class="icon"><use href="#i-menu"></use></svg>';
      };
      menuToggle?.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
        menuToggle.innerHTML = open ? '<svg class="icon"><use href="#i-close"></use></svg>' : '<svg class="icon"><use href="#i-menu"></use></svg>';
      });
      nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
      document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });

      // Scroll reveals. Content remains visible when reduced motion is enabled.
      const revealItems = document.querySelectorAll('.reveal');
      if ('IntersectionObserver' in window && !reduceMotion) {
        const observer = new IntersectionObserver((entries, currentObserver) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              currentObserver.unobserve(entry.target);
            }
          });
        }, { threshold: .12, rootMargin: '0px 0px -24px 0px' });
        revealItems.forEach(item => observer.observe(item));
      } else {
        revealItems.forEach(item => item.classList.add('is-visible'));
      }

      // Workflow steps are informational: all stages remain visible; only CSS hover feedback is used.
      document.querySelectorAll('.step[data-step]').forEach((step, index) => {
        step.style.setProperty('--step-index', String(index));
      });

      // Software map layers are independently switchable.
      document.querySelectorAll('[data-toggle-layer]').forEach(button => {
        button.addEventListener('click', () => {
          const layer = button.dataset.toggleLayer;
          const active = button.getAttribute('aria-pressed') === 'true';
          button.setAttribute('aria-pressed', String(!active));
          document.querySelectorAll(`[data-layer="${layer}"]`).forEach(target => target.classList.toggle('layer-hidden', active));
        });
      });

      // Select a mapped zone to inspect its current status.
      const zoneDetails = {
        'A-03': ['Участок A-03', 'Обнаружены предварительные отметки. Оператор может проверить и подтвердить контур.'],
        'B-07': ['Участок B-07', 'Контур выделен для дополнительного просмотра и уточнения границ.'],
        'C-02': ['Участок C-02', 'Зона ожидает проверки перед включением в план работ.']
      };
      const areaTitle = document.getElementById('areaTitle');
      const areaDescription = document.getElementById('areaDescription');
      document.querySelectorAll('[data-zone]').forEach(zone => {
        const selectZone = () => {
          const details = zoneDetails[zone.dataset.zone];
          if (!details) return;
          areaTitle.textContent = details[0];
          areaDescription.textContent = details[1];
          document.querySelectorAll('[data-zone]').forEach(other => other.classList.toggle('selected', other === zone));
        };
        zone.addEventListener('click', selectZone);
        zone.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectZone(); }
        });
      });


      // AeroField map controls: tabs, search, map presentation, drawing points and flight parameters.
      const mapRoot = document.getElementById('softwareMap');
      const consoleHelp = document.getElementById('consoleHelp');
      const consoleTabs = [...document.querySelectorAll('[data-console-tab]')];
      const tabCopy = {
        route: 'Пример маршрута по сохранённому снимку. Параметры ниже меняют ориентировочные показатели, а не геометрию маршрута.',
        hotspots: 'Показаны предварительные зоны обнаружения. Перед планированием обработки их проверяет оператор.',
        weather: 'Погодные условия учитываются перед планированием вылета. Данные прогноза подключаются к рабочей системе отдельно.'
      };
      consoleTabs.forEach(tab => tab.addEventListener('click', () => {
        consoleTabs.forEach(other => { const active = other === tab; other.classList.toggle('is-active', active); other.setAttribute('aria-selected', String(active)); });
        consoleHelp.textContent = tabCopy[tab.dataset.consoleTab] || '';
        document.querySelectorAll('[data-layer="route"]').forEach(el => el.classList.toggle('layer-hidden', tab.dataset.consoleTab !== 'route'));
        document.querySelectorAll('[data-layer="hotspots"]').forEach(el => el.classList.toggle('layer-hidden', tab.dataset.consoleTab === 'weather'));
      }));
      document.querySelectorAll('[data-map-mode]').forEach(button => button.addEventListener('click', () => {
        document.querySelectorAll('[data-map-mode]').forEach(item => { item.classList.toggle('is-active', item === button); item.setAttribute('aria-pressed',String(item===button)); });
        mapRoot?.classList.toggle('show-scheme', button.dataset.mapMode === 'scheme');
      }));
      document.querySelectorAll('.map-thumb').forEach(button => button.addEventListener('click', () => {
        document.querySelectorAll('.map-thumb').forEach(item => {
          item.classList.toggle('is-active', item === button);
          item.setAttribute('aria-pressed', String(item === button));
        });
        const image = mapRoot?.querySelector('.software-satellite');
        const index = Number(button.dataset.thumb);
        const shot = detectionShots[index];
        if (image) {
          image.src = shot ? shot.src : 'assets/aerofield-map.webp';
          image.alt = shot ? `${shot.label}: кадр с разметкой борщевика` : 'Спутниковая карта AeroField с контуром выбранного поля и линиями проходов';
        }
        mapRoot?.classList.toggle('is-zoomed-shot', Boolean(shot));
        if (consoleHelp) consoleHelp.textContent = shot ? `${shot.label}: сохранённый кадр обнаружения борщевика. Для работы с картой вернитесь к общему виду.` : 'Общий вид поля. Параметры маршрута приведены для примера.';
      }));
      const searchForm = document.getElementById('mapSearch');
      searchForm?.addEventListener('submit', event => {
        event.preventDefault();
        const query = document.getElementById('mapSearchInput').value.trim();
        const zoneId = query.toUpperCase().replace(/А/g,'A').replace(/В/g,'B').replace(/С/g,'C').match(/[ABC]-?\d{2}/)?.[0]?.replace(/^([ABC])(\d)/,'$1-$2');
        const zone = [...document.querySelectorAll('[data-zone]')].find(item => item.dataset.zone === zoneId);
        if (!zone) { consoleHelp.textContent = 'Доступны только три участка на сохранённом снимке: A-03, B-07 и C-02. Географический поиск не подключён.'; return; }
        document.querySelector('[data-thumb="0"]')?.click();
        document.querySelector('[data-console-tab="hotspots"]')?.click();
        zone.dispatchEvent(new MouseEvent('click', { bubbles: false }));
        consoleHelp.textContent = `Выбран участок ${zoneId} на сохранённом снимке.`;
      });
      const sliderIds = [['widthSlider','widthValue'],['overlapSlider','overlapValue'],['speedSlider','speedValue']];
      function updateEstimate() {
        sliderIds.forEach(([id,out]) => document.getElementById(out).textContent = document.getElementById(id).value);
        const width = +document.getElementById('widthSlider').value;
        const overlap = +document.getElementById('overlapSlider').value;
        const speed = +document.getElementById('speedSlider').value;
        const ratio = 9 / (width * (1 - overlap/100));
        const distance = Math.round(16068 * ratio);
        document.getElementById('metricDistance').textContent = distance.toLocaleString('ru-RU');
        document.getElementById('metricDuration').textContent = (distance / speed / 60).toFixed(1).replace('.',',');
        document.getElementById('metricRows').textContent = Math.max(1,Math.round(87*ratio));
      }
      sliderIds.forEach(([id]) => document.getElementById(id)?.addEventListener('input',updateEstimate));
      updateEstimate();
      let drawingField = false;
      let drawnPointCount = 0;
      const drawButton = document.getElementById('drawFieldBtn');
      const copyButton = document.getElementById('copyPointsBtn');
      const drawLayer = document.getElementById('drawLayer');
      drawButton?.addEventListener('click', () => {
        drawingField = !drawingField;
        if (drawingField) document.querySelector('[data-thumb="0"]')?.click();
        mapRoot?.classList.toggle('is-drawing', drawingField);
        drawButton.classList.toggle('is-active', drawingField);
        drawButton.setAttribute('aria-pressed', String(drawingField));
        consoleHelp.textContent = drawingField ? 'Режим рисования включён. Нажмите на карту, чтобы добавить вершины границы участка.' : 'Режим рисования выключен. Добавленные точки остаются на снимке.';
      });
      mapRoot?.addEventListener('click', event => {
        if (!drawingField || mapRoot.classList.contains('is-zoomed-shot') || event.target.closest('.map-corner-top')) return;
        const rect = mapRoot.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 1435;
        const y = ((event.clientY - rect.top) / rect.height) * 617;
        const point = document.createElementNS('http://www.w3.org/2000/svg','circle');
        point.setAttribute('cx',String(x)); point.setAttribute('cy',String(y)); point.setAttribute('r','9'); point.setAttribute('class','draw-point');
        drawLayer?.appendChild(point); drawnPointCount++;
        consoleHelp.textContent = `Добавлена точка ${drawnPointCount}. Продолжайте отмечать границу участка.`;
      });
      copyButton?.addEventListener('click', async () => {
        const points = [...(drawLayer?.children || [])].map((node,i) => `${i+1}: ${Math.round(Number(node.getAttribute('cx')))}, ${Math.round(Number(node.getAttribute('cy')))}`);
        if (!points.length) { consoleHelp.textContent = 'Сначала добавьте точки на карту.'; return; }
        const text = 'Координаты в пикселях исходного снимка (не GPS):\n' + points.join('\n');
        try { await navigator.clipboard.writeText(text); consoleHelp.textContent = 'Координаты на снимке (не GPS) скопированы.'; }
        catch { consoleHelp.textContent = text; }
      });

      document.getElementById('clearPointsBtn')?.addEventListener('click', () => { drawLayer?.replaceChildren(); drawnPointCount = 0; consoleHelp.textContent = 'Добавленные точки очищены.'; });

      // Product calls-to-action preselect the matching interest in the lead form.
      const interestSelect = document.getElementById('leadInterest');
      document.querySelectorAll('[data-interest]').forEach(link => {
        link.addEventListener('click', () => {
          if (interestSelect) interestSelect.value = link.dataset.interest;
        });
      });

      // Accessible FAQ: keep one answer open at a time.
      const faqItems = [...document.querySelectorAll('.faq-item')];
      faqItems.forEach(item => item.addEventListener('toggle', () => {
        if (item.open) faqItems.forEach(other => { if (other !== item) other.open = false; });
      }));

      // Backend adapter. In a Base44 app, expose the configured client as window.base44,
      // or set window.AGROPROJECT_LEAD_ENDPOINT to a POST endpoint before this script runs.
      const form = document.getElementById('leadForm');
      const formStatus = document.getElementById('formStatus');
      const submitButton = document.getElementById('submitLead');
      async function saveLead(payload) {
        const base44Client = window.base44;
        if (base44Client?.entities?.Lead?.create) {
          return await base44Client.entities.Lead.create(payload);
        }
        const endpoint = window.AGROPROJECT_LEAD_ENDPOINT;
        if (typeof endpoint === 'string' && endpoint.trim()) {
          const response = await fetch(endpoint, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return await response.json().catch(() => ({ ok: true }));
        }
        throw new Error('Backend is not configured');
      }
      form?.addEventListener('submit', async event => {
        event.preventDefault();
        formStatus.className = 'form-status';
        formStatus.textContent = '';
        if (!form.reportValidity()) return;
        const phone = form.elements.phone.value.trim();
        const email = form.elements.email.value.trim();
        if (!phone && !email) {
          formStatus.textContent = 'Укажите телефон или электронную почту, чтобы мы могли ответить.';
          formStatus.classList.add('show', 'error');
          (!phone ? form.elements.phone : form.elements.email).focus();
          return;
        }
        const payload = Object.fromEntries(new FormData(form).entries());
        payload.source = 'website';
        payload.created_at = new Date().toISOString();
        submitButton.disabled = true;
        submitButton.textContent = 'Отправляем…';
        try {
          await saveLead(payload);
          formStatus.textContent = 'Спасибо! Заявка отправлена, данные сохранены.';
          formStatus.classList.add('show', 'success');
          form.reset();
        } catch (error) {
          console.error('AgroProject lead form:', error);
          formStatus.textContent = 'Не удалось отправить заявку: форма пока не подключена к серверу. Данные не сохранены. Пожалуйста, попробуйте позже.';
          formStatus.classList.add('show', 'error');
        } finally {
          submitButton.disabled = false;
          submitButton.innerHTML = 'Отправить заявку <svg class="icon"><use href="#i-arrow"></use></svg>';
        }
      });
    })();
