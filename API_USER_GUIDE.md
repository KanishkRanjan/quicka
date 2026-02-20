# CTF API User Guide

This guide is for participants who wish to interact with the CTF game directly via the API (using `curl`, Postman, or custom scripts).

## 1. Authentication
All requests must include your JWT token in the `Authorization` header.

**Header Format:**
```
Authorization: Bearer <YOUR_TOKEN>
```

## 2. Game Loop
The game consists of a series of levels. Your goal is to solve the current level to unlock the next one.

### Step 1: Get Current Level Status
Check your current assignment. This tells you what to do next.

**Request:**
```bash
curl -X GET http://localhost:3000/api/game/status \
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

**Response (CLI Level Example):**
```json
{
  "level_id": "60d5ecb8b487343512112345",
  "title": "Bash Basics",
  "type": "CLI",
  "difficulty": "EASY",
  "riddle_text": "Find the flag in /root/flag.txt",
  "docker_image": "ctf-level-1",
  "docker_command": "docker run -it ctf-level-1",
  "status": "IN_PROGRESS"
}
```
*Action:* Run the `docker_command` in your terminal. Find the flag inside the container.

**Response (Physical Level Example):**
```json
{
  "level_id": "60d5ecb8b487343512112346",
  "title": "Campus Hunt",
  "type": "PHYSICAL",
  "difficulty": "EASY",
  "riddle_text": "Go to the Library - History Section...",
  "status": "IN_PROGRESS"
}
```
*Action:* Go to the location described in `riddle_text` and find the QR code/secret string.

### Step 2: Submit Solution

#### For CLI Levels
Submit the flag you found.

**Request:**
```bash
curl -X POST http://localhost:3000/api/game/submit-flag \
  -H "Authorization: Bearer <YOUR_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"flag": "CTF{found_flag_here}"}'
```

#### For Physical Levels
Submit the location code.

**Request:**
```bash
curl -X POST http://localhost:3000/api/game/unlock \
  -H "Authorization: Bearer <YOUR_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"location_code": "FOUND_SECRET_CODE"}'
```

## 3. Progression System
-   **Tiers**: EASY -> MEDIUM -> HARD -> VERY_HARD
-   **Advancement**: You must solve **3 levels** of your current difficulty tier to unlock the next tier.
-   **Sequence**: You must alternate between **CLI** and **PHYSICAL** levels. The sequence always starts with a CLI level, followed by a PHYSICAL level, and so on.
-   **Selection**: Levels are randomly assigned from the pool of uncompleted levels in your current tier, respecting the required type (CLI/PHYSICAL).

## 4. Tips
-   If you get stuck, re-read the `riddle_text` or `description`.
-   For CLI levels, make sure you are running the Docker container with the exact command provided in the status response.
