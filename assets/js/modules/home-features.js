import { auth } from '../firebase.js';

const DIAGNOSIS_RESULT = {
  name: 'Monstera',
  status: '98% Saudável',
  advice: 'Rega quando os primeiros 2–3 cm de terra estiverem secos.'
};

const WEATHER_ENDPOINT = 'https://api.open-meteo.com/v1/forecast';
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
let diagnosisImageUrl = '';

const GARDEN_MISSION_LEVELS = [
  {
    title: 'Jardineiro Iniciante',
    missions: [
      { id: 'water-a-plant', label: 'Regar uma planta do teu jardim', points: 20 },
      { id: 'photograph-a-flower', label: 'Fotografar uma flor', points: 30 }
    ]
  },
  {
    title: 'Cuidador Verde',
    missions: [
      { id: 'inspect-leaves', label: 'Verificar as folhas de uma planta', points: 25 },
      { id: 'update-watering', label: 'Atualizar a próxima data de rega', points: 25 },
      { id: 'explore-catalog', label: 'Consultar uma espécie no catálogo', points: 25 }
    ]
  },
  {
    title: 'Explorador Botânico',
    missions: [
      { id: 'add-a-plant', label: 'Adicionar uma planta ao teu jardim', points: 25 },
      { id: 'favorite-a-species', label: 'Guardar uma espécie como favorita', points: 25 },
      { id: 'complete-watering', label: 'Registar uma rega concluída', points: 25 },
      { id: 'check-plant-light', label: 'Verificar a luminosidade ideal de uma planta', points: 25 }
    ]
  },
  {
    title: 'Guardião da Flora',
    missions: [
      { id: 'add-care-routine', label: 'Criar uma rotina de cuidados', points: 25 },
      { id: 'check-weather', label: 'Consultar a previsão meteorológica', points: 25 },
      { id: 'review-soil', label: 'Registar o tipo de solo de uma planta', points: 25 },
      { id: 'check-watering-agenda', label: 'Consultar a agenda de regas', points: 25 },
      { id: 'explore-new-species', label: 'Descobrir uma nova espécie no catálogo', points: 25 }
    ]
  },
  {
    title: 'Mestre do Jardim',
    missions: [
      { id: 'care-for-two-plants', label: 'Cuidar de duas plantas do teu jardim', points: 25 },
      { id: 'review-care-routines', label: 'Rever as rotinas de cuidados', points: 25 },
      { id: 'add-catalog-species', label: 'Adicionar uma espécie ao teu catálogo pessoal', points: 25 },
      { id: 'check-plant-health', label: 'Verificar o estado de saúde de uma planta', points: 25 },
      { id: 'plan-next-watering', label: 'Planear as próximas regas', points: 25 },
      { id: 'backup-garden', label: 'Criar uma cópia de segurança do jardim', points: 25 }
    ]
  },
  {
    title: 'Mentor Botânico',
    missions: [
      { id: 'document-plant-growth', label: 'Registar o crescimento de uma planta', points: 25 },
      { id: 'review-lighting', label: 'Rever a exposição solar das plantas', points: 25 },
      { id: 'organize-plant-collection', label: 'Organizar a coleção do jardim', points: 25 },
      { id: 'check-plant-needs', label: 'Rever as necessidades de uma espécie', points: 25 },
      { id: 'review-watering-history', label: 'Consultar o histórico de regas', points: 25 },
      { id: 'share-plant-knowledge', label: 'Partilhar uma dica de cuidados com alguém', points: 25 }
    ]
  },
  {
    title: 'Guardião da Biodiversidade',
    missions: [
      { id: 'discover-native-species', label: 'Descobrir uma espécie nativa', points: 25 },
      { id: 'support-pollinators', label: 'Identificar uma planta amiga dos polinizadores', points: 25 },
      { id: 'review-sustainable-care', label: 'Aplicar um cuidado sustentável no jardim', points: 25 },
      { id: 'learn-about-biodiversity', label: 'Aprender sobre a biodiversidade local', points: 25 },
      { id: 'grow-a-new-species', label: 'Adicionar uma nova espécie à coleção', points: 25 },
      { id: 'care-for-the-environment', label: 'Reduzir o desperdício na rotina de cuidados', points: 25 }
    ]
  },
  {
    title: 'Lenda Botânica',
    missions: [
      { id: 'review-entire-garden', label: 'Rever os cuidados de todo o jardim', points: 25 },
      { id: 'complete-plant-profiles', label: 'Completar as informações das plantas', points: 25 },
      { id: 'plan-seasonal-care', label: 'Preparar os cuidados para a próxima estação', points: 25 },
      { id: 'explore-plant-families', label: 'Explorar uma nova família de plantas', points: 25 },
      { id: 'preserve-garden-records', label: 'Guardar uma cópia atualizada do jardim', points: 25 },
      { id: 'celebrate-green-progress', label: 'Celebrar o progresso do teu jardim', points: 25 }
    ]
  }
];

export function setupHomeFeatures() {
  setupPlantDiagnosis();
  setupWeatherAlert();
  setupGardenMissions();
}

function setupPlantDiagnosis() {
  const fileInput = document.getElementById('plant-diagnosis-file');
  const button = document.getElementById('plant-diagnosis-button');
  const preview = document.getElementById('plant-diagnosis-preview');
  const status = document.getElementById('plant-diagnosis-status');
  if (!fileInput || !button || !preview || !status) return;

  button.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const [file] = fileInput.files ?? [];
    fileInput.value = '';
    if (!file) return;

    status.textContent = '';
    if (!file.type.startsWith('image/')) {
      status.textContent = 'Escolhe um ficheiro de imagem válido.';
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      status.textContent = 'A imagem deve ter no máximo 10 MB.';
      return;
    }

    if (diagnosisImageUrl) URL.revokeObjectURL(diagnosisImageUrl);
    diagnosisImageUrl = URL.createObjectURL(file);
    preview.replaceChildren();

    const loading = document.createElement('div');
    loading.className = 'diagnosis-loading';
    loading.setAttribute('role', 'status');
    loading.textContent = 'A analisar a folha...';
    preview.append(loading);
    button.disabled = true;

    try {
      await new Promise((resolve) => window.setTimeout(resolve, 2000));
      const card = document.createElement('article');
      card.className = 'diagnosis-result-card';

      const image = document.createElement('img');
      image.className = 'diagnosis-result-photo';
      image.src = diagnosisImageUrl;
      image.alt = `Fotografia da planta identificada como ${DIAGNOSIS_RESULT.name}`;

      const content = document.createElement('div');
      content.className = 'diagnosis-result-content';
      const heading = document.createElement('h3');
      heading.textContent = DIAGNOSIS_RESULT.name;
      const health = document.createElement('p');
      health.className = 'diagnosis-result-health';
      health.textContent = DIAGNOSIS_RESULT.status;
      const advice = document.createElement('p');
      advice.className = 'diagnosis-result-advice';
      advice.textContent = `💧 ${DIAGNOSIS_RESULT.advice}`;
      const disclaimer = document.createElement('p');
      disclaimer.className = 'diagnosis-result-disclaimer';
      disclaimer.textContent = 'Demonstração: a fotografia não foi analisada por IA.';

      content.append(heading, health, advice, disclaimer);
      card.append(image, content);
      preview.replaceChildren(card);
    } catch (error) {
      console.error('Não foi possível apresentar o diagnóstico da planta:', error);
      status.textContent = 'Não foi possível apresentar o diagnóstico. Tenta novamente.';
    } finally {
      button.disabled = false;
    }
  });

  window.addEventListener('pagehide', () => {
    if (diagnosisImageUrl) {
      URL.revokeObjectURL(diagnosisImageUrl);
      diagnosisImageUrl = '';
    }
  }, { once: true });
}

function setupWeatherAlert() {
  const button = document.getElementById('weather-check-button');
  const alert = document.getElementById('weather-alert');
  const status = document.getElementById('weather-status');
  if (!button || !alert || !status) return;

  button.addEventListener('click', async () => {
    if (window.location.protocol === 'file:' || !window.isSecureContext) {
      status.textContent = 'A localização requer HTTPS ou localhost. Abre a aplicação através de um servidor local seguro.';
      return;
    }
    if (!navigator.geolocation) {
      status.textContent = 'Este navegador não disponibiliza a localização.';
      return;
    }

    button.disabled = true;
    button.textContent = 'A consultar previsão…';
    status.textContent = '';
    try {
      const position = await getCurrentPosition();
      const forecast = await getWeatherForecast(position.coords.latitude, position.coords.longitude);
      renderWeatherAlert(alert, forecast);
    } catch (error) {
      console.error('Não foi possível consultar a meteorologia local:', error);
      status.textContent = error instanceof Error
        ? error.message
        : 'Não foi possível consultar a previsão. Tenta novamente.';
    } finally {
      button.disabled = false;
      button.textContent = 'Atualizar previsão local';
    }
  });
}

function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, (error) => {
      const messages = {
        1: 'A permissão de localização foi recusada. Ativa-a nas definições do navegador.',
        2: 'Não foi possível determinar a localização. Verifica o sinal e tenta novamente.',
        3: 'A localização demorou demasiado tempo. Tenta novamente.'
      };
      reject(new Error(messages[error.code] || 'Ocorreu um erro ao obter a localização.'));
    }, {
      enableHighAccuracy: false,
      maximumAge: 15 * 60 * 1000,
      timeout: 10 * 1000
    });
  });
}

async function getWeatherForecast(latitude, longitude) {
  const url = new URL(WEATHER_ENDPOINT);
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m',
    daily: 'precipitation_probability_max,precipitation_sum,temperature_2m_max',
    forecast_days: '1',
    timezone: 'auto'
  });

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 12 * 1000);
  let response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error('A consulta meteorológica demorou demasiado tempo. Tenta novamente.');
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
  if (!response.ok) {
    throw new Error('O serviço meteorológico não respondeu. Tenta novamente mais tarde.');
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('A resposta meteorológica não era válida. Tenta novamente.');
  }
  const values = {
    currentTemperature: data.current?.temperature_2m,
    maxTemperature: data.daily?.temperature_2m_max?.[0],
    rainProbability: data.daily?.precipitation_probability_max?.[0],
    rainAmount: data.daily?.precipitation_sum?.[0]
  };
  if (Object.values(values).some((value) => !Number.isFinite(value))) {
    throw new Error('O serviço meteorológico devolveu uma previsão incompleta. Tenta novamente.');
  }
  return values;
}

function renderWeatherAlert(container, forecast) {
  const rainExpected = forecast.rainProbability >= 50 || forecast.rainAmount >= 2;
  const icon = document.createElement('span');
  icon.className = 'weather-alert__icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = rainExpected ? '🌧️' : '☀️';

  const message = document.createElement('p');
  message.className = 'weather-alert__message';
  if (rainExpected) {
    message.textContent = 'Previsão de chuva: Não é necessário regar hoje';
  } else if (forecast.maxTemperature >= 28) {
    message.textContent = `Dia quente (${Math.round(forecast.maxTemperature)}°C): Regar hoje à noite`;
  } else {
    message.textContent = `Sem chuva prevista (${Math.round(forecast.maxTemperature)}°C): Verifica a terra antes de regar`;
  }

  container.className = `weather-alert weather-alert--${rainExpected ? 'rain' : 'sun'}`;
  container.replaceChildren(icon, message);
}

export function setupGardenMissions(userId = auth.currentUser?.uid) {
  const title = document.getElementById('missions-title');
  const pointsDisplay = document.getElementById('missions-points');
  const levelTargetDisplay = document.getElementById('missions-level-target');
  const totalPointsDisplay = document.getElementById('missions-total-points');
  const progress = document.querySelector('.missions-progress');
  const progressFill = document.getElementById('missions-progress-fill');
  const caption = document.getElementById('missions-progress-caption');
  const missionList = document.getElementById('missions-list');
  const missionStatus = document.getElementById('missions-status');
  const levelTrack = document.getElementById('missions-level-track');
  const missionsTool = missionList?.closest('.missions-tool');
  if (
    !title || !pointsDisplay || !levelTargetDisplay || !totalPointsDisplay ||
    !progress || !progressFill || !caption || !missionList || !missionStatus || !levelTrack || !userId
  ) return;

  const storageKey = `floraura-garden-missions-v1:${userId}`;
  const legend = missionList.querySelector('legend');
  let state;

  try {
    const stored = localStorage.getItem(storageKey);
    state = stored === null
      ? { level: 1, completedMissionIds: [] }
      : JSON.parse(stored);
    if (
      !state ||
      !Number.isInteger(state.level) ||
      state.level < 1 ||
      state.level > GARDEN_MISSION_LEVELS.length ||
      !Array.isArray(state.completedMissionIds) ||
      state.completedMissionIds.some((id) => typeof id !== 'string')
    ) {
      throw new Error('O progresso dos desafios guardado tem um formato inválido.');
    }

    const validMissionIds = new Set(
      GARDEN_MISSION_LEVELS[state.level - 1].missions.map((mission) => mission.id)
    );
    if (
      new Set(state.completedMissionIds).size !== state.completedMissionIds.length ||
      state.completedMissionIds.some((id) => !validMissionIds.has(id))
    ) {
      throw new Error('O progresso guardado não corresponde aos desafios deste nível.');
    }

    const currentLevel = GARDEN_MISSION_LEVELS[state.level - 1];
    const currentLevelComplete = currentLevel.missions.every((mission) =>
      state.completedMissionIds.includes(mission.id)
    );
    if (currentLevelComplete && state.level < GARDEN_MISSION_LEVELS.length) {
      state = { level: state.level + 1, completedMissionIds: [] };
      try {
        localStorage.setItem(storageKey, JSON.stringify(state));
      } catch (storageError) {
        console.error('Não foi possível guardar automaticamente a passagem de nível:', storageError);
      }
    }
  } catch (error) {
    console.error('Não foi possível carregar o progresso dos desafios:', error);
    missionStatus.textContent = 'Não foi possível carregar o progresso dos desafios. Os dados guardados não foram alterados.';
    missionStatus.classList.add('missions-status--error');
    return;
  }

  let levelTransitionTimer = null;

  function render(announcement = '') {
    const level = GARDEN_MISSION_LEVELS[state.level - 1];
    const completed = new Set(state.completedMissionIds);
    const levelTarget = level.missions.reduce((sum, mission) => sum + mission.points, 0);
    const levelPoints = level.missions.reduce(
      (sum, mission) => sum + (completed.has(mission.id) ? mission.points : 0),
      0
    );
    const previousLevelPoints = GARDEN_MISSION_LEVELS
      .slice(0, state.level - 1)
      .reduce(
        (sum, previousLevel) => sum + previousLevel.missions.reduce(
          (levelSum, mission) => levelSum + mission.points,
          0
        ),
        0
      );
    const totalPoints = previousLevelPoints + levelPoints;
    const percentage = levelTarget ? (levelPoints / levelTarget) * 100 : 0;

    title.textContent = `Nível ${state.level} — ${level.title}`;
    levelTrack.style.setProperty('--missions-level-count', String(GARDEN_MISSION_LEVELS.length));
    pointsDisplay.textContent = String(levelPoints);
    levelTargetDisplay.textContent = String(levelTarget);
    totalPointsDisplay.textContent = String(totalPoints);
    progress.setAttribute('aria-valuemax', String(levelTarget));
    progress.setAttribute('aria-valuenow', String(levelPoints));
    progress.setAttribute('aria-valuetext', `${levelPoints} de ${levelTarget} pontos neste nível`);
    progressFill.style.width = `${percentage}%`;
    caption.textContent = state.level === GARDEN_MISSION_LEVELS.length && levelPoints === levelTarget
      ? 'Nível máximo alcançado!'
      : `Faltam ${levelTarget - levelPoints} pts para o próximo nível`;
    missionStatus.textContent = announcement;
    missionStatus.classList.remove('missions-status--error');

    const levelItems = GARDEN_MISSION_LEVELS.map((levelInfo, index) => {
      const levelNumber = index + 1;
      const item = document.createElement('div');
      item.className = 'missions-level-step';
      item.textContent = String(levelNumber);
      item.setAttribute('aria-label', `Nível ${levelNumber}: ${levelInfo.title}`);
      if (levelNumber < state.level) item.classList.add('is-complete');
      if (levelNumber === state.level) {
        item.classList.add('is-current');
        item.setAttribute('aria-current', 'step');
      }
      return item;
    });
    levelTrack.replaceChildren(...levelItems);

    const missionItems = level.missions.map((mission) => {
      const item = document.createElement('label');
      const checkbox = document.createElement('input');
      const label = document.createElement('span');
      const points = document.createElement('strong');

      item.className = `mission-item${completed.has(mission.id) ? ' is-completed' : ''}`;
      checkbox.type = 'checkbox';
      checkbox.id = `mission-${state.level}-${mission.id}`;
      checkbox.checked = completed.has(mission.id);
      checkbox.addEventListener('change', () => {
        const nextCompleted = new Set(state.completedMissionIds);
        if (checkbox.checked) {
          nextCompleted.add(mission.id);
        } else {
          nextCompleted.delete(mission.id);
        }

        const allCompleted = level.missions.every((levelMission) => nextCompleted.has(levelMission.id));
        const completedState = {
          level: state.level,
          completedMissionIds: [...nextCompleted]
        };

        try {
          localStorage.setItem(storageKey, JSON.stringify(completedState));
        } catch (error) {
          console.error('Não foi possível guardar o progresso dos desafios:', error);
          render();
          missionStatus.textContent = 'Não foi possível guardar o progresso. Verifica o espaço disponível no navegador.';
          missionStatus.classList.add('missions-status--error');
          return;
        }

        state = completedState;
        if (allCompleted && state.level < GARDEN_MISSION_LEVELS.length) {
          const nextLevel = GARDEN_MISSION_LEVELS[state.level];
          render(`Nível ${state.level} concluído! A preparar o nível ${state.level + 1} — ${nextLevel.title}.`);
          missionsTool?.classList.add('is-level-complete');
          missionList.querySelectorAll('input').forEach((input) => {
            input.disabled = true;
          });

          if (levelTransitionTimer) window.clearTimeout(levelTransitionTimer);
          levelTransitionTimer = window.setTimeout(() => {
            state = { level: state.level + 1, completedMissionIds: [] };
            try {
              localStorage.setItem(storageKey, JSON.stringify(state));
            } catch (error) {
              console.error('Não foi possível guardar a passagem de nível:', error);
            }
            missionsTool?.classList.remove('is-level-complete');
            render(`Parabéns! Subiste para o nível ${state.level} — ${GARDEN_MISSION_LEVELS[state.level - 1].title}.`);
            levelTransitionTimer = null;
          }, 1400);
        } else if (allCompleted) {
          render(`Parabéns! Atingiste o nível máximo de ${level.title}.`);
          missionsTool?.classList.add('is-level-complete');
        } else {
          missionsTool?.classList.remove('is-level-complete');
          render();
        }
      });
      label.textContent = mission.label;
      points.textContent = `+${mission.points} pts`;
      item.append(checkbox, label, points);
      return item;
    });

    missionList.replaceChildren(legend, ...missionItems);
  }

  render();
}
