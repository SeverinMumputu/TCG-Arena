// 🎵 Musique de fond
const music = document.getElementById('arena-music');

// --- Gestion PV ---
function updateHP(avatarBorder, hp) {
  const circle = avatarBorder.querySelector('.hp-progress');
  const maxHP = 30;
  const offset = 314 * (1 - hp / maxHP);
  circle.style.strokeDashoffset = offset;
}
document.querySelectorAll('.avatar-border').forEach(border => updateHP(border, 30));

// --- Gestion Score ---
let scoreIA = 150;
let scorePlayer = 150;
const scoreDisplay = document.getElementById('score-display');
function updateScore() {
  scoreDisplay.textContent = `IA: ${scoreIA} | Vous: ${scorePlayer}`;
}
updateScore();

// --- Popups synchronisés ---
const hpPopup = document.getElementById('hp-popup');
const scorePopup = document.getElementById('score-popup');
const hpClose = document.getElementById('popup-close');
const scoreClose = document.getElementById('score-popup-close');

// Étape 1 : PV popup affiché par défaut
hpPopup.style.display = 'flex';
scorePopup.style.display = 'none';

hpClose.addEventListener('click', () => {
  hpPopup.style.display = 'none';
  scorePopup.style.display = 'flex';
});

scoreClose.addEventListener('click', () => {
  scorePopup.style.display = 'none';
  music.play().catch(err => console.log("Lecture audio bloquée :", err));
  startGameTimer();
  startTurn('player'); // Démarre la partie
});

// --- Timer de jeu général ---
let totalTime = 9 * 60;
const timerElement = document.getElementById('game-timer');
let timerInterval;

function startGameTimer() {
  timerInterval = setInterval(() => {
    const minutes = Math.floor(totalTime / 60);
    const seconds = totalTime % 60;
    timerElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    if (totalTime <= 0) {
      clearInterval(timerInterval);
      alert("⏳ Temps écoulé ! La partie est terminée.");
    }
    totalTime--;
  }, 1000);
}

// --- Particules feu ---
function createPopupFireEffect(containerSelector) {
  const popupFire = document.querySelector(`${containerSelector} .popup-fire`);
  setInterval(() => {
    const p = document.createElement('div');
    p.style.position = 'absolute';
    p.style.width = '4px';
    p.style.height = '4px';
    p.style.borderRadius = '50%';
    p.style.background = `rgba(255, ${100+Math.random()*100}, 0, 1)`;
    p.style.left = `${Math.random()*100}%`;
    p.style.top = '100%';
    p.style.transition = 'all 1s linear';
    popupFire.appendChild(p);
    setTimeout(() => { p.style.top = '0%'; p.style.opacity = 0; }, 50);
    setTimeout(() => p.remove(), 1000);
  }, 150);
}
createPopupFireEffect('#hp-popup');
createPopupFireEffect('#score-popup');

// --- Variables de base ---
const cards = document.querySelectorAll('.player-card');
const playerDrop = document.querySelector('.player-drop');
const iaDrop = document.querySelector('.ia-drop');
const dropMessage = document.getElementById('drop-message');
const iaPopup = document.getElementById('ia-popup');
const iaPopupClose = document.getElementById('ia-popup-close');
const turnTimer = document.querySelector('.turn-timer');
const turnIndicator = document.querySelector('.turn-indicator');

let currentPlayer = 'player';
let timeLeft = 9;
let pressureTimer;
let thinkingTimeout;
let playerCanPlay = false;
let draggedCard = null;

document.querySelectorAll('.player-hand .card').forEach(card => {
    card.addEventListener('touchstart', e => {
        draggedCard = card.cloneNode(true);
        draggedCard.style.position = 'absolute';
        draggedCard.style.width = '90px';
        draggedCard.style.height = '130px';
        draggedCard.style.pointerEvents = 'none';
        draggedCard.style.zIndex = '1000';
        document.body.appendChild(draggedCard);
    });

    card.addEventListener('touchmove', e => {
        if (!draggedCard) return;
        const touch = e.touches[0];
        draggedCard.style.left = (touch.pageX - 45) + 'px';
        draggedCard.style.top = (touch.pageY - 65) + 'px';
    });

    card.addEventListener('touchend', e => {
        if (!draggedCard) return;
        const touch = e.changedTouches[0];
        const dropZone = document.elementFromPoint(touch.clientX, touch.clientY);

        if (dropZone && dropZone.classList.contains('player-drop')) {
            dropZone.appendChild(draggedCard);
            draggedCard.style.position = 'absolute';
            draggedCard.style.left = (touch.pageX - dropZone.getBoundingClientRect().left - 45) + 'px';
            draggedCard.style.top = (touch.pageY - dropZone.getBoundingClientRect().top - 65) + 'px';
        } else {
            draggedCard.remove();
        }

        draggedCard = null;
    });
});


// --- Désactiver interaction IA ---
const iaCards = document.querySelectorAll('.ia-card, .ia-drop .played-card');

iaCards.forEach(card => {
  card.draggable = false;
  card.addEventListener('mousedown', e => e.preventDefault());
});

// Popup IA info
window.addEventListener('load', () => {
  iaPopup.style.display = 'flex';
});
iaPopupClose.addEventListener('click', () => {
  iaPopup.style.display = 'none';
});

// --- Drag & Drop ---
cards.forEach(card => {
  card.addEventListener('dragstart', e => {
    e.dataTransfer.setData('card', card.src);
    setTimeout(() => card.style.visibility = 'hidden', 0);
    dropMessage.classList.add('visible');
  });


  card.addEventListener('dragend', () => {
    card.style.visibility = 'visible';
    dropMessage.classList.remove('visible');
  });
});


playerDrop.addEventListener('dragover', e => {
  if (currentPlayer !== 'player' || !playerCanPlay) return;
  e.preventDefault();
  playerDrop.style.boxShadow = '0 0 15px rgba(255,200,120,0.7) inset';
});
playerDrop.addEventListener('dragleave', () => {
  playerDrop.style.boxShadow = 'none';
});
playerDrop.addEventListener('drop', e => {
  if (currentPlayer !== 'player' || !playerCanPlay) return;
  e.preventDefault();
  playerDrop.style.boxShadow = 'none';
  dropMessage.classList.remove('visible');

  const cardSrc = e.dataTransfer.getData('card');
  if (cardSrc) {
    const newCard = document.createElement('img');
    newCard.src = cardSrc;
    newCard.className = 'played-card';
    newCard.style.position = 'absolute';
    newCard.style.width = '90px';
    newCard.style.height = '130px';
    newCard.style.left = `${e.offsetX - 45}px`;
    newCard.style.top = `${e.offsetY - 65}px`;
    playerDrop.appendChild(newCard);

    clearTimers();
    endTurn();
  }
});

// --- Indicateur de tour ---
function updateTurnIndicator() {
  const avatar = document.querySelector(currentPlayer === 'player' ? '.avatar-player' : '.avatar-ia');
  const rect = avatar.getBoundingClientRect();
  const arenaRect = document.querySelector('.arena-rect').getBoundingClientRect();

  turnIndicator.style.top = `${rect.top - arenaRect.top - 40}px`;
  turnIndicator.style.left = `${rect.left - arenaRect.left + rect.width / 2 - 60}px`;
  turnIndicator.textContent = currentPlayer === 'player' ? "Votre tour" : "Tour de l'IA";
  turnIndicator.style.display = 'block';
}

// --- Gestion du tour ---
function startTurn(player) {
  currentPlayer = player;
  playerCanPlay = player === 'player';

  updateTurnIndicator();
  hideTurnTimer();
  clearTimers();

  if (player === 'player') {
    thinkingTimeout = setTimeout(() => {
      showTurnTimer();
      launchPressureCountdown();
    }, 10000);
  }

  if (player === 'ia') {
    thinkingTimeout = setTimeout(() => {
      showTurnTimer();
      launchPressureCountdown();

      const randomPlayTime = Math.floor(Math.random() * 9 + 1) * 1000;
      setTimeout(() => {
        if (currentPlayer === 'ia') {
          iaPlayCard("Card_8.jpg");
          clearTimers();
          endTurn();
        }
      }, randomPlayTime);
    }, 10000);
  }
}

function endTurn() {
  clearTimers();
  hideTurnTimer();
  playerCanPlay = false;
  const nextPlayer = currentPlayer === 'player' ? 'ia' : 'player';
  startTurn(nextPlayer);
}

function launchPressureCountdown() {
  timeLeft = 9;
  turnTimer.textContent = timeLeft;
  showTurnTimer();

  pressureTimer = setInterval(() => {
    timeLeft--;
    turnTimer.textContent = timeLeft;

    if (timeLeft <= 0) {
      clearTimers();
      endTurn();
    }
  }, 1000);
}

function showTurnTimer() {
  const avatar = document.querySelector(currentPlayer === 'player' ? '.avatar-player' : '.avatar-ia');
  const rect = avatar.getBoundingClientRect();
  const arenaRect = document.querySelector('.arena-rect').getBoundingClientRect();

  turnTimer.style.top = `${rect.top - arenaRect.top - 30}px`;
  turnTimer.style.left = `${rect.left - arenaRect.left + rect.width / 2 - 20}px`;
  turnTimer.style.display = 'block';
  turnTimer.classList.add('active');
}

function hideTurnTimer() {
  turnTimer.style.display = 'none';
  turnTimer.classList.remove('active');
}

function clearTimers() {
  clearInterval(pressureTimer);
  clearTimeout(thinkingTimeout);
}

// --- IA joue ---
function iaPlayCard(realCardSrc) {
  const card = document.createElement('img');
  card.src = 'Card_Empty.jpg'; // image neutre visible
  card.dataset.realCard = realCardSrc;
  card.className = 'played-card';
  card.style.position = 'absolute';
  card.style.width = '90px';
  card.style.height = '130px';
  card.style.left = `${Math.random() * (iaDrop.clientWidth - 90)}px`;
  card.style.top = `${Math.random() * (iaDrop.clientHeight - 130)}px`;
  iaDrop.appendChild(card);
}

// --- Démarrage supprimé du body, déclenché après "Compris"
startTurn('player') 
//déplacé dans le bouton "Compris" du dernier popup
