// ============================================================
// PLANET PROTECTORS: THE FINAL AWAKENING
// GITHUB PAGES COMPATIBLE MISSION SYSTEM
// ============================================================

const STORAGE_KEY = "planetProtectorsCampaign";

const missions = [
    {
        id: 1,
        name: "THE AWAKENING",
        description: "Discover Earth's environmental crisis and begin the journey to save our planet.",
        location: "Earth",
        environmental_issues: [
            "Climate Change",
            "Pollution",
            "Deforestation",
            "Biodiversity Loss",
            "Water Scarcity"
        ],
        objectives: [
            "Explore the Minecraft-style world",
            "Discover the environmental crisis",
            "Identify the major threats to Earth",
            "Prepare for the restoration missions"
        ],
        completion_message: "THE AWAKENING IS COMPLETE. YOUR JOURNEY TO SAVE EARTH BEGINS!",
        reward: "Environmental Guardian",
        completed: false,
        unlocked: true
    },
    {
        id: 2,
        name: "FOREST OF SHADOWS",
        description: "The forests are disappearing. Wildlife is losing its home, ecosystems are collapsing, and the land is being damaged.",
        location: "The Endangered Forest",
        environmental_issues: [
            "Deforestation",
            "Illegal Logging",
            "Forest Fires",
            "Habitat Destruction",
            "Biodiversity Loss",
            "Soil Erosion",
            "Human-Wildlife Conflict",
            "Desertification"
        ],
        objectives: [
            "Explore the damaged forest",
            "Identify areas affected by deforestation",
            "Restore damaged forest land",
            "Replant trees and regenerate vegetation",
            "Protect wildlife habitats",
            "Restore biodiversity",
            "Complete the forest restoration project"
        ],
        completion_message: "THE FOREST IS REBORN. WILDLIFE RETURNS AND THE ECOSYSTEM RECOVERS!",
        reward: "Forest Protector",
        completed: false,
        unlocked: false
    },
    {
        id: 3,
        name: "OCEAN'S LAST CRY",
        description: "The oceans are in danger. Pollution, destructive fishing practices, and climate change threaten marine ecosystems.",
        location: "The Dying Ocean",
        environmental_issues: [
            "Plastic Pollution",
            "Oil Spills",
            "Overfishing",
            "Coral Bleaching",
            "Ocean Acidification",
            "Marine Habitat Destruction",
            "Ghost Fishing Gear",
            "Marine Biodiversity Loss"
        ],
        objectives: [
            "Explore the polluted ocean",
            "Identify plastic pollution hotspots",
            "Clean up marine waste",
            "Restore damaged marine habitats",
            "Protect endangered marine species",
            "Help restore coral ecosystems",
            "Complete the ocean restoration project"
        ],
        completion_message: "THE OCEAN IS HEALING. MARINE LIFE RETURNS AND THE WATERS BEGIN TO RECOVER!",
        reward: "Ocean Guardian",
        completed: false,
        unlocked: false
    },
    {
        id: 4,
        name: "THE FINAL AWAKENING",
        description: "The final battle for Earth's future begins. Restore the planet by tackling global environmental crises and building a sustainable world.",
        location: "Planet Earth",
        environmental_issues: [
            "Climate Change",
            "Air Pollution",
            "Water Scarcity",
            "Waste Accumulation",
            "Ecosystem Collapse",
            "Energy Crisis",
            "Global Biodiversity Loss"
        ],
        objectives: [
            "Restore damaged ecosystems",
            "Reduce environmental pollution",
            "Improve access to clean water",
            "Introduce renewable energy solutions",
            "Restore biodiversity",
            "Build a sustainable environment",
            "Complete the global restoration project"
        ],
        completion_message: "EARTH IS RESTORED! YOU HAVE BECOME A PLANET PROTECTOR!",
        reward: "LEGENDARY PLANET PROTECTOR",
        completed: false,
        unlocked: false
    }
];

let missionData = missions;
let activeMission = 1;
let completedMissionIDs = new Set();

function saveCampaign() {
    const campaign = {
        currentMission: activeMission,
        missions: missionData
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(campaign));
}

function loadCampaignProgress() {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
        try {
            const campaign = JSON.parse(saved);

            if (Array.isArray(campaign.missions)) {
                missionData = campaign.missions;
                activeMission = campaign.currentMission || 1;

                completedMissionIDs = new Set(
                    missionData
                        .filter(mission => mission.completed)
                        .map(mission => mission.id)
                );
            }
        } catch (error) {
            console.error("Campaign save loading error:", error);
        }
    }

    showMission(activeMission);
}

function loadMission() {
    loadCampaignProgress();
}

function showMission(missionID) {
    const mission = missionData.find(
        m => Number(m.id) === Number(missionID)
    );

    if (!mission) {
        console.warn("Mission not found:", missionID);
        return;
    }

    if (!mission.unlocked) {
        console.warn("This mission is locked!");
        return;
    }

    activeMission = Number(missionID);
    saveCampaign();

    let hud = document.getElementById("missionHUD");

    if (!hud) {
        hud = document.createElement("div");
        hud.id = "missionHUD";

        Object.assign(hud.style, {
            position: "absolute",
            top: "65px",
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

        <p style="color:#00ff88;font-weight:bold;">
            ${mission.completed ? "MISSION COMPLETED" : "MISSION ACTIVE"}
        </p>
    `;

    hud.style.display = "block";
    resetMissionHUDTimer();

    let missionHint = document.getElementById("missionHint");

if (!missionHint) {
    missionHint = document.createElement("button");
    missionHint.id = "missionHint";
    missionHint.textContent = "SHOW MISSION (M)";

    Object.assign(missionHint.style, {
        position: "absolute",
        top: "15px",
        left: "20px",
        padding: "12px 18px",
        background: "#087a48",
        color: "white",
        fontFamily: "Arial, sans-serif",
        fontWeight: "bold",
        border: "2px solid #00ff88",
        borderRadius: "10px",
        cursor: "pointer",
        zIndex: "1001"
    });

    if (gameContainer) {
        gameContainer.appendChild(missionHint);
    }

    missionHint.addEventListener("click", function() {
        const hud = document.getElementById("missionHUD");

        if (hud) {
            hud.style.display = "block";
            resetMissionHUDTimer();
        }
    });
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

document.addEventListener("keydown", function(event) {
    if (!event.repeat && event.key.toLowerCase() === "m") {
        const hud = document.getElementById("missionHUD");

        if (hud) {
            hud.style.display = "block";
            resetMissionHUDTimer();
        }
    }
});

function completeDisplayedMission() {
    if (!missionData.length) {
        return {
            missionID: activeMission,
            completed: false,
            campaignComplete: false
        };
    }

    const mission = missionData.find(
        m => Number(m.id) === activeMission
    );

    if (!mission || !mission.unlocked) {
        return {
            missionID: activeMission,
            completed: false,
            campaignComplete: false
        };
    }

    mission.completed = true;
    completedMissionIDs.add(activeMission);

    const hud = document.getElementById("missionHUD");

    if (hud) {
        const status = hud.querySelector("p:last-child");

        if (status) {
            status.textContent = "MISSION COMPLETED!";
            status.style.color = "#00ff88";
            status.style.fontWeight = "bold";
        }
    }

    let campaignComplete = activeMission >= missionData.length;

    if (!campaignComplete) {
        missionData[activeMission].unlocked = true;
    }

    saveCampaign();

    return {
        missionID: activeMission,
        completed: true,
        campaignComplete: campaignComplete,
        completionMessage: mission.completion_message,
        nextMission: campaignComplete ? null : activeMission + 1
    };
}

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

    if (missionData.some(m => Number(m.id) === nextID && m.unlocked)) {
        showMission(nextID);
        saveCampaign();
        return true;
    }

    return false;
}

function previousMission() {
    if (activeMission > 1) {
        showMission(activeMission - 1);
    }
}

function resetMissionDisplay() {
    activeMission = 1;
    completedMissionIDs.clear();

    missionData.forEach(mission => {
        mission.completed = false;
        mission.unlocked = false;
    });

    missionData[0].unlocked = true;

    saveCampaign();
    showMission(1);
}

function resetCampaign() {
    resetMissionDisplay();

    return {
        success: true,
        message: "CAMPAIGN RESET!",
        currentMission: activeMission,
        missions: missionData
    };
}

window.loadMission = loadMission;
window.showMission = showMission;
window.nextMission = nextMission;
window.previousMission = previousMission;
window.completeDisplayedMission = completeDisplayedMission;
window.setActiveMission = setActiveMission;
window.resetMissionDisplay = resetMissionDisplay;
window.resetCampaign = resetCampaign;
