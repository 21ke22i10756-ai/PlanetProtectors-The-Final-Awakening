// ============================================================
// PLANET PROTECTORS: THE FINAL AWAKENING
// SEQUENTIAL MISSION DISPLAY SYSTEM
// ============================================================

let missionData = [];
let activeMission = 1;
let completedMissionIDs = new Set();

async function loadMission() {
    try {
        const response = await fetch("/api/missions");

        if (!response.ok) {
            throw new Error("Mission API unavailable");
        }

        const data = await response.json();
        if (!Array.isArray(data)) {
            throw new Error("Mission API must return an array of missions");
        }
        missionData = data;
        if (!missionData.length) {
            console.warn("Mission API returned no missions.");
            return;
        }
        showMission(activeMission);
    } catch (error) {
        console.error("Mission loading error:", error);
    }
}

function showMission(missionID) {
    const mission = missionData.find(m => Number(m.id) === Number(missionID));
    if (!mission) {
        console.warn("Mission not found:", missionID);
        return;
    }

    activeMission = Number(missionID);

    let hud = document.getElementById("missionHUD");

    if (!hud) {
        hud = document.createElement("div");
        hud.id = "missionHUD";
        Object.assign(hud.style, {
            position: "absolute",
            top: "20px",
            left: "20px",
            padding: "20px",
            background: "rgba(0,0,0,0.88)",
            color: "white",
            fontFamily: "Arial, sans-serif",
            zIndex: "1000",
            width: "300px",
            maxHeight: "70vh",
            overflowY: "auto",
            border: "2px solid #00ff88",
            borderRadius: "12px",
            boxSizing: "border-box"
        });
        const gameContainer = document.getElementById("game-container");
        if (!gameContainer) {
            console.error("Mission HUD cannot be created: #game-container was not found.");
            return;
        }
        gameContainer.appendChild(hud);
    }

    const issues = Array.isArray(mission.environmental_issues)
        ? mission.environmental_issues : [];
    const objectives = Array.isArray(mission.objectives)
        ? mission.objectives : [];

    hud.innerHTML = `
        <h2>MISSION ${mission.id}</h2>
        <h3>${escapeMissionHTML(mission.name)}</h3>
        <p>${escapeMissionHTML(mission.description)}</p>
        <p><strong>LOCATION:</strong> ${escapeMissionHTML(mission.location || "Unknown")}</p>
        <h3>ENVIRONMENTAL CRISES</h3>
        <ul>${issues.map(issue => `<li>${escapeMissionHTML(issue)}</li>`).join("")}</ul>
        <h3>OBJECTIVES</h3>
        <ul>${objectives.map(objective => `<li>${escapeMissionHTML(objective)}</li>`).join("")}</ul>
        <p><strong>REWARD:</strong> ${escapeMissionHTML(mission.reward)}</p>
        <p style="color:#00ff88;font-weight:bold;">${mission.completed ? "MISSION COMPLETED" : "MISSION ACTIVE"}</p>
    `;

    hud.style.display = "block";
    resetMissionHUDTimer();

    let missionHint = document.getElementById("missionHint");

    if (!missionHint) {
        missionHint = document.createElement("div");
        missionHint.id = "missionHint";
        missionHint.textContent = "MISSION INSTRUCTIONS (M)";
        Object.assign(missionHint.style, {
            position: "absolute",
            top: "20px",
            right: "200px",
            padding: "12px 18px",
            background: "rgba(0,0,0,0.8)",
            color: "white",
            fontFamily: "Arial, sans-serif",
            fontWeight: "bold",
            border: "2px solid #00ff88",
            borderRadius: "10px",
            zIndex: "1000"
        });
        const gameContainer = document.getElementById("game-container");
        if (gameContainer) gameContainer.appendChild(missionHint);
    }
}

function escapeMissionHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[character]));
}

function resetMissionHUDTimer() {
    const hud = document.getElementById("missionHUD");
    if (!hud) return;

    clearTimeout(window.missionHUDTimer);
    window.missionHUDTimer = setTimeout(() => {
        hud.style.display = "none";
    }, 20000);
}

// Press M to reopen the current mission instructions.
document.addEventListener("keydown", function(event) {
    if (!event.repeat && event.key.toLowerCase() === "m") {
        const hud = document.getElementById("missionHUD");
        if (hud) {
            hud.style.display = "block";
            resetMissionHUDTimer();
        }
    }
});

// Called by the campaign/game when the active mission is completed.
function completeDisplayedMission() {
    if (!missionData.length || !missionData.some(m => Number(m.id) === activeMission)) {
        console.warn("Cannot complete a mission before mission data is loaded.");
        return { missionID: activeMission, completed: false, campaignComplete: false };
    }

    completedMissionIDs.add(activeMission);

    const mission = missionData.find(m => Number(m.id) === activeMission);
    if (mission) mission.completed = true;

    const hud = document.getElementById("missionHUD");
    if (hud && mission) {
        const status = hud.querySelector("p:last-child");
        if (status) {
            status.textContent = "MISSION COMPLETED!";
            status.style.color = "#00ff88";
            status.style.fontWeight = "bold";
        }
    }

    return {
        missionID: activeMission,
        completed: true,
        campaignComplete: activeMission >= missionData.length
    };
}

// Show a particular mission by ID. Campaign progression should be controlled
// by the game completion logic; this function only updates the HUD.
function setActiveMission(missionID) {
    showMission(missionID);
}

function nextMission() {
    const currentIsComplete = completedMissionIDs.has(activeMission);
    if (!currentIsComplete) {
        console.warn("Complete the current mission before advancing.");
        return false;
    }

    const nextID = activeMission + 1;
    if (missionData.some(m => Number(m.id) === nextID)) {
        showMission(nextID);
        return true;
    }

    return false;
}

function previousMission() {
    // Previous missions may be revisited for instructions, but this does not
    // change campaign completion or unlock state.
    if (activeMission > 1) {
        showMission(activeMission - 1);
    }
}

function resetMissionDisplay() {
    activeMission = 1;
    completedMissionIDs.clear();
    missionData.forEach(mission => {
        mission.completed = false;
    });
    showMission(1);
}

window.loadMission = loadMission;
window.showMission = showMission;
window.nextMission = nextMission;
window.previousMission = previousMission;
window.completeDisplayedMission = completeDisplayedMission;
window.setActiveMission = setActiveMission;
window.resetMissionDisplay = resetMissionDisplay;
