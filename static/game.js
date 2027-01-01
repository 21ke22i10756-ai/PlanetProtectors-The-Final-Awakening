function startGame() {
    document.getElementById("startButton").style.display = "none";

    const welcome = document.getElementById("welcomeMessage");
    welcome.textContent = "WELCOME TO PLANET PROTECTORS!";
    welcome.style.display = "block";

    setTimeout(function() {
        welcome.style.display = "none";
        showInstructions();
    }, 3000);
}

function showInstructions() {
    const instructions = document.getElementById("instructionsPage");
    instructions.style.display = "block";

    setTimeout(function() {
        instructions.style.display = "none";
        startActualGame();
    }, 10000);
}

function startActualGame() {
    document.getElementById("game-container").style.display = "block";

    window.start3DWorld();

    // Show mission HUD when the character enters the game
    setTimeout(function() {
        window.loadMission();
    }, 8000);
}
