# CTF Game API Documentation & Frontend Guide

This document outlines the API endpoints used by the frontend application to interact with the CTF game logic. It specifically details how flags are handled, submitted, and verified, along with integration steps for frontend engineers.

## 1. Authentication

All game endpoints requires authentication via JWT.

-   **Header**: `Authorization` or `x-access-token`
-   **Format**: `Bearer <your_jwt_token>`

## 2. Core Concepts

The CTF platform uses a level-based progression system.

1.  **Levels**: Users advance through levels sequentially. Levels can be:
    *   **CLI**: Requires running a Docker container.
    *   **PHYSICAL**: Requires finding a real-world location or code.
2.  **Flags**:
    *   **CLI Levels**: A static flag is hidden within the Docker container. The user must find it and submit it.
    *   **Physical Levels**: A static location code (or secret) is found at the physical location.
3.  **Submission**: The frontend submits the plaintext flag found by the user. The server hashes it and compares it with the stored hash.

## 3. Difficulty Progression
The game features a difficulty tier system: **EASY -> MEDIUM -> HARD -> VERY_HARD**.
-   **Unlock Rule**: Users must solve **3 levels** of the current difficulty to unlock the next tier.
-   **Sequence**: Users must strictly alternate between **CLI** and **PHYSICAL** levels (CLI -> PHYSICAL -> CLI...).
-   **Level Selection**: The system randomly selects an uncompleted level from the user's current difficulty pool, respecting the alternating sequence.

## 3. Endpoints

### 3.1 Get Game Status
Retrieves the current user's level, status, and connection details. Call this on page load.

-   **URL**: `/api/game/status`
-   **Method**: `GET`
-   **Auth Required**: Yes

#### Success Response (CLI Level)
```json
{
  "level_id": "60d5ecb8b487343512112345",
  "title": "Bash Basics",
  "type": "CLI",
  "difficulty": "EASY",
  "riddle_text": "Find the flag in /root/flag.txt",
  "status": "IN_PROGRESS",
  "docker_image": "ctf-level-1",
  "docker_command": "docker run -it ctf-level-1"
}
```

#### Success Response (Physical Level)
```json
{
  "level_id": "60d5ecb8b487343512112346",
  "title": "Campus Hunt",
  "type": "PHYSICAL",
  "riddle_text": "Go to the Library - History Section...", // Dynamic based on assigned location
  "status": "IN_PROGRESS" 
}
```

> **Note**: For Physical levels, the `riddle_text` is dynamically assigned based on load balancing. Users are transparently routed to a specific location (e.g., Library, Gym, etc.).

> **Security Note**: The `assigned_flag` is NOT included in this response.

---

### 3.2 Submit Flag (CLI Levels)
Submits a flag found in a CLI challenge for verification.

-   **URL**: `/game/submit-flag`
-   **Method**: `POST`
-   **Auth Required**: Yes

#### Request Body
```json
{
  "flag": "CTF{some_unique_flag_string}"
}
```

#### Success Response
```json
{
  "message": "Correct! Next level unlocked.",
  "next_level": 2
}
```

#### Error Response (Incorrect Flag)
```json
{
  "message": "Incorrect flag"
}
```

#### Error Response (No Active Session)
```json
{
  "message": "No active session or flag generated. Please run the Docker container."
}
```

---

### 3.3 Unlock Physical Level
Submits a location code or secret for a physical/real-world challenge.

-   **URL**: `/game/unlock`
-   **Method**: `POST`
-   **Auth Required**: Yes

#### Request Body
```json
{
  "location_code": "secret_location_code"
}
```

#### Success Response
```json
{
  "message": "Level completed! Next level unlocked.",
  "next_level": 3
}
```

#### Error Response
```json
{
  "message": "Invalid location code"
}
```

## 4. Frontend Integration Guide

### Workflow: Game Dashboard

1.  **Initialize**:
    *   On component mount, call `GET /game/status`.
    *   Store the response in state specific to the level type (`CLI` or `PHYSICAL`).

2.  **Display Logic**:
    *   **If `type === 'CLI'`**:
        *   Display `riddle_text`.
        *   Render a **Code Block** containing the `docker_command` from the response. Add a "Copy" button for better UX.
        *   Render an **Input Field** specific for "Flag Submission".
        *   On Submit, call `POST /game/submit-flag`.
    *   **If `type === 'PHYSICAL'`**:
        *   Display `riddle_text`.
        *   Render an **Input Field** specific for "Location Code".
        *   On Submit, call `POST /game/unlock`.

3.  **Handling Success**:
    *   If the API returns a 200 OK with `next_level`, show a success modal/toast.
    *   **Refresh the Game Status**: Immediately call `GET /game/status` again to load the *new* level details.

4.  **Handling Errors**:
    *   **400 Bad Request**: Show the error `message` (e.g., "Incorrect flag") in a toast or below the input field. Do not refresh the page.
    *   **401 Unauthorized**: Redirect the user to the Login page.

### Example React Hook (Conceptual)

```javascript
const submitFlag = async (flag) => {
  try {
    const response = await api.post('/game/submit-flag', { flag });
    toast.success(response.data.message);
    fetchGameStatus(); // Reload to get next level
  } catch (error) {
    if (error.response?.status === 400) {
      toast.error(error.response.data.message); // "Incorrect flag"
    } else {
      toast.error("An error occurred");
    }
  }
};
```
