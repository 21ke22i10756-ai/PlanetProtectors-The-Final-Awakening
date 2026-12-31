# ============================================================
# PLANET PROTECTORS: THE FINAL AWAKENING
# SEQUENTIAL CAMPAIGN MISSION SYSTEM
# ============================================================

missions = [
    {
        "id": 1,
        "name": "THE AWAKENING",
        "description": "Discover Earth's environmental crisis and begin the journey to save our planet.",
        "location": "Earth",
        "environmental_issues": [
            "Climate Change",
            "Pollution",
            "Deforestation",
            "Biodiversity Loss",
            "Water Scarcity"
        ],
        "objectives": [
            "Explore the Minecraft-style world",
            "Discover the environmental crisis",
            "Identify the major threats to Earth",
            "Prepare for the restoration missions"
        ],
        "completion_message": "THE AWAKENING IS COMPLETE. YOUR JOURNEY TO SAVE EARTH BEGINS!",
        "reward": "Environmental Guardian",
        "completed": False,
        "unlocked": True
    },
    {
        "id": 2,
        "name": "FOREST OF SHADOWS",
        "description": "The forests are disappearing. Wildlife is losing its home, ecosystems are collapsing, and the land is being damaged.",
        "location": "The Endangered Forest",
        "environmental_issues": [
            "Deforestation",
            "Illegal Logging",
            "Forest Fires",
            "Habitat Destruction",
            "Biodiversity Loss",
            "Soil Erosion",
            "Human-Wildlife Conflict",
            "Desertification"
        ],
        "objectives": [
            "Explore the damaged forest",
            "Identify areas affected by deforestation",
            "Restore damaged forest land",
            "Replant trees and regenerate vegetation",
            "Protect wildlife habitats",
            "Restore biodiversity",
            "Complete the forest restoration project"
        ],
        "completion_message": "THE FOREST IS REBORN. WILDLIFE RETURNS AND THE ECOSYSTEM RECOVERS!",
        "reward": "Forest Protector",
        "completed": False,
        "unlocked": False
    },
    {
        "id": 3,
        "name": "OCEAN'S LAST CRY",
        "description": "The oceans are in danger. Pollution, destructive fishing practices, and climate change threaten marine ecosystems.",
        "location": "The Dying Ocean",
        "environmental_issues": [
            "Plastic Pollution",
            "Oil Spills",
            "Overfishing",
            "Coral Bleaching",
            "Ocean Acidification",
            "Marine Habitat Destruction",
            "Ghost Fishing Gear",
            "Marine Biodiversity Loss"
        ],
        "objectives": [
            "Explore the polluted ocean",
            "Identify plastic pollution hotspots",
            "Clean up marine waste",
            "Restore damaged marine habitats",
            "Protect endangered marine species",
            "Help restore coral ecosystems",
            "Complete the ocean restoration project"
        ],
        "completion_message": "THE OCEAN IS HEALING. MARINE LIFE RETURNS AND THE WATERS BEGIN TO RECOVER!",
        "reward": "Ocean Guardian",
        "completed": False,
        "unlocked": False
    },
    {
        "id": 4,
        "name": "THE FINAL AWAKENING",
        "description": "The final battle for Earth's future begins. Restore the planet by tackling global environmental crises and building a sustainable world.",
        "location": "Planet Earth",
        "environmental_issues": [
            "Climate Change",
            "Air Pollution",
            "Water Scarcity",
            "Waste Accumulation",
            "Ecosystem Collapse",
            "Energy Crisis",
            "Global Biodiversity Loss"
        ],
        "objectives": [
            "Restore damaged ecosystems",
            "Reduce environmental pollution",
            "Improve access to clean water",
            "Introduce renewable energy solutions",
            "Restore biodiversity",
            "Build a sustainable environment",
            "Complete the global restoration project"
        ],
        "completion_message": "EARTH IS RESTORED! YOU HAVE BECOME A PLANET PROTECTOR!",
        "reward": "LEGENDARY PLANET PROTECTOR",
        "completed": False,
        "unlocked": False
    }
]

current_mission = 1


def get_mission():
    """Return the current campaign mission."""
    return missions[current_mission - 1]


def get_all_missions():
    """Return all missions for the mission HUD/API."""
    return missions


def get_current_mission():
    """Return the current mission ID."""
    return current_mission


def get_mission_by_id(mission_id):
    """Return a mission by ID, or None if the ID is invalid."""
    for mission in missions:
        if mission["id"] == mission_id:
            return mission
    return None


def is_campaign_complete():
    """True only after every mission has been completed."""
    return all(mission["completed"] for mission in missions)


def complete_mission():
    """Complete the current mission and unlock only the next one."""
    global current_mission

    mission = get_mission()
    mission["completed"] = True

    if current_mission < len(missions):
        current_mission += 1
        missions[current_mission - 1]["unlocked"] = True
        return {
            "success": True,
            "mission_completed": mission["id"],
            "completion_message": mission["completion_message"],
            "campaign_complete": False,
            "next_mission": current_mission,
            "message": "MISSION COMPLETE! NEXT MISSION UNLOCKED!"
        }

    return {
        "success": True,
        "mission_completed": mission["id"],
        "completion_message": mission["completion_message"],
        "campaign_complete": True,
        "next_mission": None,
        "message": "CAMPAIGN COMPLETE! EARTH HAS BEEN RESTORED!"
    }


def reset_campaign():
    """Reset mission completion and unlocks to the start of the campaign."""
    global current_mission

    current_mission = 1

    for mission in missions:
        mission["completed"] = False
        mission["unlocked"] = False

    missions[0]["unlocked"] = True
    return "CAMPAIGN RESET!"
