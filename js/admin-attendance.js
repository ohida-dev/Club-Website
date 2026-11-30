// Attendance management elements

const attendanceSessionForm =
    document.getElementById("attendance-session-form");

const attendanceEvent =
    document.getElementById("attendance-event");

const sessionDuration =
    document.getElementById("session-duration");

const generateQrButton =
    document.getElementById("generate-qr-button");

const attendanceMessage =
    document.getElementById("attendance-message");

const qrPlaceholder =
    document.getElementById("qr-placeholder");

const qrResult =
    document.getElementById("qr-result");

const qrCode =
    document.getElementById("qr-code");

const qrEventTitle =
    document.getElementById("qr-event-title");

const sessionStatus =
    document.getElementById("session-status");

const sessionCountdown =
    document.getElementById("session-countdown");

const sessionExpiry =
    document.getElementById("session-expiry");

const copyLinkButton =
    document.getElementById("copy-link-button");

const downloadQrButton =
    document.getElementById("download-qr-button");

const closeSessionButton =
    document.getElementById("close-session-button");

const attendanceSessionsList =
    document.getElementById("attendance-sessions-list");


// Application state

let attendanceEvents = [];

let attendanceSessions = [];

let currentSession = null;

let currentAttendanceLink = "";

let countdownInterval = null;

let generatingSession = false;


// Display feedback messages

function showAttendanceMessage(message, type) {

    attendanceMessage.textContent = message;

    attendanceMessage.className = `message-${type}`;

}


// Format date and time

function formatSessionDate(date) {

    return new Date(date).toLocaleString("en-US", {

        month: "short",

        day: "numeric",

        year: "numeric",

        hour: "2-digit",

        minute: "2-digit",

        hour12: false

    });

}


// Find an event by its ID

function findAttendanceEvent(eventId) {

    return attendanceEvents.find(event =>
        event.id === eventId
    );

}


// Determine session status

function getSessionStatus(session) {

    if (!session.is_active) {

        return "closed";

    }

    if (new Date(session.expires_at).getTime() <= Date.now()) {

        return "expired";

    }

    return "active";

}


// Load events from Supabase

async function loadAttendanceEvents() {

    generateQrButton.disabled = true;

    try {

        const { data, error } = await supabaseClient
            .from("events")
            .select("id, title, event_date")
            .order("event_date", { ascending: false });

        if (error) {

            throw error;

        }

        attendanceEvents = data || [];

        attendanceEvent.replaceChildren();


        const placeholder = document.createElement("option");

        placeholder.value = "";

        placeholder.textContent = attendanceEvents.length
            ? "Choose an event"
            : "No events available";

        attendanceEvent.appendChild(placeholder);


        attendanceEvents.forEach(event => {

            const option = document.createElement("option");

            option.value = event.id;

            option.textContent =
                `${event.title} — ${event.event_date}`;

            attendanceEvent.appendChild(option);

        });

        generateQrButton.disabled =
            attendanceEvents.length === 0;

    } catch (error) {

        console.error("Failed to load events:", error);

        attendanceEvent.replaceChildren();

        const option = document.createElement("option");

        option.value = "";

        option.textContent = "Unable to load events";

        attendanceEvent.appendChild(option);

        showAttendanceMessage(
            "Unable to retrieve events. Please refresh.",
            "error"
        );

    }

}


// Generate attendance link

function buildAttendanceLink(token) {

    const url = new URL(
        "../attendance.html",
        window.location.href
    );

    url.searchParams.set("token", token);

    return url.href;

}


// Update countdown

function updateSessionCountdown() {

    if (!currentSession) {

        return;

    }

    const status = getSessionStatus(currentSession);

    sessionStatus.textContent =
        status.charAt(0).toUpperCase() + status.slice(1);

    sessionStatus.className = `session-status ${status}`;

    const isActive = status === "active";

    copyLinkButton.disabled = !isActive;

    downloadQrButton.disabled = !isActive;

    closeSessionButton.disabled = !isActive;


    if (!isActive) {

        sessionCountdown.textContent = "00:00";

        clearInterval(countdownInterval);

        countdownInterval = null;

        renderAttendanceSessions();

        return;

    }


    const remainingMilliseconds =
        new Date(currentSession.expires_at).getTime()
        - Date.now();

    const totalSeconds = Math.max(
        0,
        Math.ceil(remainingMilliseconds / 1000)
    );

    const hours = Math.floor(totalSeconds / 3600);

    const minutes = Math.floor(
        (totalSeconds % 3600) / 60
    );

    const seconds = totalSeconds % 60;


    const formattedMinutes =
        String(minutes).padStart(2, "0");

    const formattedSeconds =
        String(seconds).padStart(2, "0");


    sessionCountdown.textContent = hours > 0

        ? `${String(hours).padStart(2, "0")}:${formattedMinutes}:${formattedSeconds}`

        : `${formattedMinutes}:${formattedSeconds}`;

}


// Display generated QR code

function displayAttendanceSession(session) {

    clearInterval(countdownInterval);

    countdownInterval = null;

    currentSession = session;

    currentAttendanceLink =
        buildAttendanceLink(session.token);


    const event = findAttendanceEvent(session.event_id);

    qrEventTitle.textContent =
        event ? event.title : "Club Event";


    qrPlaceholder.hidden = true;

    qrResult.hidden = false;

    qrCode.replaceChildren();


    new QRCode(qrCode, {

        text: currentAttendanceLink,

        width: 240,

        height: 240,

        colorDark: "#000000",

        colorLight: "#ffffff",

        correctLevel: QRCode.CorrectLevel.M

    });


    sessionExpiry.textContent =
        "Expires: " + formatSessionDate(session.expires_at);


    updateSessionCountdown();


    if (getSessionStatus(session) === "active") {

        countdownInterval = setInterval(
            updateSessionCountdown,
            1000
        );

    }

}


// CREATE: Generate attendance session

attendanceSessionForm.addEventListener(
    "submit",
    async event => {

        event.preventDefault();

        if (generatingSession) {

            return;

        }

        const eventId = attendanceEvent.value;

        const duration = Number(sessionDuration.value);


        if (!eventId) {

            showAttendanceMessage(
                "Please select an event.",
                "error"
            );

            return;

        }


        if (
            !Number.isInteger(duration) ||
            duration < 1 ||
            duration > 1440
        ) {

            showAttendanceMessage(
                "Duration must be between 1 and 1440 minutes.",
                "error"
            );

            return;

        }


        if (typeof QRCode === "undefined") {

            showAttendanceMessage(
                "QR library failed to load. Please refresh.",
                "error"
            );

            return;

        }


        generatingSession = true;

        generateQrButton.disabled = true;

        generateQrButton.textContent = "Generating...";


        try {

            const { data, error } = await supabaseClient.rpc(

                "create_attendance_session",

                {

                    p_event_id: eventId,

                    p_duration_minutes: duration

                }

            );


            if (error) {

                throw error;

            }


            const session = {

                id: data.session_id,

                event_id: data.event_id,

                token: data.token,

                expires_at: data.expires_at,

                is_active: true

            };


            displayAttendanceSession(session);


            showAttendanceMessage(
                "Attendance session created successfully!",
                "success"
            );


            await loadAttendanceSessions();

        } catch (error) {

            console.error("Failed to generate QR:", error);

            showAttendanceMessage(
                "Unable to generate QR code. Please try again.",
                "error"
            );

        } finally {

            generatingSession = false;

            generateQrButton.disabled = false;

            generateQrButton.textContent = "Generate QR Code";

        }

    }
);


// Copy attendance link

copyLinkButton.addEventListener("click", async () => {

    if (
        !currentSession ||
        getSessionStatus(currentSession) !== "active"
    ) {

        return;

    }

    try {

        await navigator.clipboard.writeText(
            currentAttendanceLink
        );

        showAttendanceMessage(
            "Attendance link copied!",
            "success"
        );

    } catch (error) {

        console.error("Clipboard error:", error);

        window.prompt(
            "Copy this attendance link:",
            currentAttendanceLink
        );

    }

});


// Download QR code

downloadQrButton.addEventListener("click", () => {

    if (
        !currentSession ||
        getSessionStatus(currentSession) !== "active"
    ) {

        return;

    }

    const canvas = qrCode.querySelector("canvas");

    if (!canvas) {

        showAttendanceMessage(
            "QR image is not available.",
            "error"
        );

        return;

    }


    // Add a white border around the downloaded QR

    const padding = 20;

    const downloadCanvas = document.createElement("canvas");

    downloadCanvas.width = canvas.width + padding * 2;

    downloadCanvas.height = canvas.height + padding * 2;

    const context = downloadCanvas.getContext("2d");

    context.fillStyle = "#ffffff";

    context.fillRect(
        0,
        0,
        downloadCanvas.width,
        downloadCanvas.height
    );

    context.drawImage(canvas, padding, padding);


    const link = document.createElement("a");

    link.href = downloadCanvas.toDataURL("image/png");

    link.download =
        `CoolKidz-attendance-${currentSession.id}.png`;

    document.body.appendChild(link);

    link.click();

    link.remove();


    showAttendanceMessage(
        "QR code downloaded successfully.",
        "success"
    );

});


// READ: Load attendance sessions

async function loadAttendanceSessions() {

    try {

        const { data, error } = await supabaseClient

            .from("attendance_sessions")

            .select("*")

            .order("created_at", { ascending: false });


        if (error) {

            throw error;

        }

        attendanceSessions = data || [];


        // Synchronize the displayed session

        if (currentSession) {

            const updatedSession = attendanceSessions.find(
                session => session.id === currentSession.id
            );

            if (updatedSession) {

                currentSession = updatedSession;

                updateSessionCountdown();

            }

        }


        renderAttendanceSessions();

    } catch (error) {

        console.error("Failed to load sessions:", error);

        attendanceSessionsList.textContent =
            "Unable to load attendance sessions.";

    }

}


// Render attendance session history

function renderAttendanceSessions() {

    attendanceSessionsList.replaceChildren();


    if (attendanceSessions.length === 0) {

        attendanceSessionsList.textContent =
            "No attendance sessions yet.";

        return;

    }


    attendanceSessions.forEach(session => {

        const event = findAttendanceEvent(session.event_id);

        const status = getSessionStatus(session);


        const card = document.createElement("article");

        card.className = "session-card";


        card.innerHTML = `

            <div class="session-card-info">

                <h3></h3>

                <p class="session-created"></p>

                <p class="session-expires"></p>

            </div>

            <div class="session-card-actions">

                <span class="session-status"></span>

                <button class="management-secondary-btn view-session">
                    View QR
                </button>

                <button class="management-delete-btn close-session">
                    Close
                </button>

            </div>

        `;


        card.querySelector("h3").textContent =
            event ? event.title : "Club Event";


        card.querySelector(".session-created").textContent =
            "Created: " + formatSessionDate(session.created_at);


        card.querySelector(".session-expires").textContent =
            "Expires: " + formatSessionDate(session.expires_at);


        const statusElement =
            card.querySelector(".session-status");

        statusElement.textContent =
            status.charAt(0).toUpperCase() + status.slice(1);

        statusElement.classList.add(status);


        const viewButton =
            card.querySelector(".view-session");

        const closeButton =
            card.querySelector(".close-session");


        viewButton.hidden = status !== "active";

        closeButton.hidden = status !== "active";


        viewButton.addEventListener("click", () => {

            if (getSessionStatus(session) !== "active") {

                renderAttendanceSessions();

                return;

            }

            displayAttendanceSession(session);

            qrResult.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

        });


        closeButton.addEventListener("click", () => {

            closeAttendanceSession(session, closeButton);

        });


        attendanceSessionsList.appendChild(card);

    });

}


// UPDATE: Close attendance session

async function closeAttendanceSession(session, button) {

    const confirmed = confirm(

        "Are you sure you want to close this attendance session?"

    );

    if (!confirmed) {

        return;

    }


    button.disabled = true;


    try {

        const { data, error } = await supabaseClient.rpc(

            "close_attendance_session",

            {

                p_session_id: session.id

            }

        );


        if (error) {

            throw error;

        }


        if (!data.success) {

            throw new Error(data.message);

        }


        if (
            currentSession &&
            currentSession.id === session.id
        ) {

            currentSession.is_active = false;

            updateSessionCountdown();

        }


        showAttendanceMessage(
            "Attendance session closed successfully.",
            "success"
        );


        await loadAttendanceSessions();

    } catch (error) {

        console.error("Failed to close session:", error);

        showAttendanceMessage(
            "Unable to close attendance session.",
            "error"
        );

    } finally {

        button.disabled =
            getSessionStatus(session) !== "active";

        if (
            button === closeSessionButton &&
            currentSession
        ) {

            button.disabled =
                getSessionStatus(currentSession) !== "active";

        }

    }

}


// Close currently displayed session

closeSessionButton.addEventListener("click", () => {

    if (currentSession) {

        closeAttendanceSession(
            currentSession,
            closeSessionButton
        );

    }

});


// Initialize after administrator verification

document.addEventListener("admin-ready", async () => {

    await loadAttendanceEvents();

    await loadAttendanceSessions();


    // Restore the most recent active session

    const activeSession = attendanceSessions.find(
        session => getSessionStatus(session) === "active"
    );

    if (activeSession) {

        displayAttendanceSession(activeSession);

    }


    // Refresh session history and synchronize server state

    setInterval(loadAttendanceSessions, 15000);


    // Keep history expiration labels updated

    setInterval(renderAttendanceSessions, 1000);

});