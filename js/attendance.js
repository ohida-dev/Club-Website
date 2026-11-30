// Attendance page elements

const attendanceLoading =
    document.getElementById("attendance-loading");

const attendanceInvalid =
    document.getElementById("attendance-invalid");

const attendanceContent =
    document.getElementById("attendance-content");

const attendanceSuccess =
    document.getElementById("attendance-success");

const invalidMessage =
    document.getElementById("invalid-message");

const attendanceEventTitle =
    document.getElementById("attendance-event-title");

const attendanceEventDate =
    document.getElementById("attendance-event-date");

const studentCountdown =
    document.getElementById("student-countdown");

const studentAttendanceForm =
    document.getElementById("student-attendance-form");

const studentName =
    document.getElementById("student-name");

const studentId =
    document.getElementById("student-id");

const studentFormMessage =
    document.getElementById("student-form-message");

const submitAttendanceButton =
    document.getElementById("submit-attendance-button");


// Application state

const urlParams = new URLSearchParams(
    window.location.search
);

const attendanceToken = urlParams.get("token");

let attendanceExpiresAt = null;

let studentCountdownInterval = null;

let validationInterval = null;

let submittingAttendance = false;

let attendanceCompleted = false;

let sessionAvailable = false;

let validatingSession = false;


// Display the appropriate page state

function showAttendanceState(state) {

    attendanceLoading.hidden = true;

    attendanceInvalid.hidden = true;

    attendanceContent.hidden = true;

    attendanceSuccess.hidden = true;


    if (state === "loading") {

        attendanceLoading.hidden = false;

    } else if (state === "invalid") {

        attendanceInvalid.hidden = false;

    } else if (state === "form") {

        attendanceContent.hidden = false;

    } else if (state === "success") {

        attendanceSuccess.hidden = false;

    }

}


// Stop timers

function stopAttendanceTimers() {

    clearInterval(studentCountdownInterval);

    clearInterval(validationInterval);

    studentCountdownInterval = null;

    validationInterval = null;

}


// Display invalid or expired session

function showInvalidAttendance(message) {

    sessionAvailable = false;

    stopAttendanceTimers();

    invalidMessage.textContent = message;

    showAttendanceState("invalid");

}


// Display form feedback

function showStudentMessage(message, type) {

    studentFormMessage.textContent = message;

    studentFormMessage.className = `message-${type}`;

}


// Format event date

function formatAttendanceDate(date) {

    return new Date(
        date + "T00:00:00"
    ).toLocaleDateString("en-US", {

        month: "long",

        day: "numeric",

        year: "numeric"

    });

}


// Update the student's countdown

function updateStudentCountdown() {

    if (!attendanceExpiresAt || attendanceCompleted) {

        return;

    }

    const remainingMilliseconds =
        new Date(attendanceExpiresAt).getTime()
        - Date.now();


    if (remainingMilliseconds <= 0) {

        studentCountdown.textContent = "00:00";

        // Confirm expiration with the server.

        validateAttendanceSession(false);

        return;

    }


    const totalSeconds = Math.ceil(
        remainingMilliseconds / 1000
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


    studentCountdown.textContent = hours > 0

        ? `${String(hours).padStart(2, "0")}:${formattedMinutes}:${formattedSeconds}`

        : `${formattedMinutes}:${formattedSeconds}`;

}


// Validate QR token through Supabase

async function validateAttendanceSession(
    initialValidation = true
) {

    if (
        attendanceCompleted ||
        validatingSession ||
        submittingAttendance
    ) {

        return;

    }


    // Check whether the token exists and is a UUID

    const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;


    if (
        !attendanceToken ||
        !uuidPattern.test(attendanceToken)
    ) {

        showInvalidAttendance(
            "Please scan a valid CoolKidz attendance QR code."
        );

        return;

    }


    validatingSession = true;


    try {

        const { data, error } = await supabaseClient.rpc(

            "validate_attendance_session",

            {

                p_token: attendanceToken

            }

        );


        if (attendanceCompleted || submittingAttendance) {

            return;

        }


        if (error) {

            throw error;

        }


        if (!data.valid) {

            showInvalidAttendance(data.message);

            return;

        }


        sessionAvailable = true;

        attendanceExpiresAt = data.expires_at;


        if (initialValidation) {

            attendanceEventTitle.textContent =
                data.event_title;

            attendanceEventDate.textContent =
                formatAttendanceDate(data.event_date);

            showAttendanceState("form");


            studentCountdownInterval = setInterval(
                updateStudentCountdown,
                1000
            );


            // Check whether an admin has closed the session

            validationInterval = setInterval(() => {

                validateAttendanceSession(false);

            }, 10000);


            updateStudentCountdown();

        }


    } catch (error) {

        console.error(
            "Attendance validation failed:",
            error
        );


        if (initialValidation) {

            showInvalidAttendance(
                "Unable to verify attendance. Please refresh and try again."
            );

        } else {

            showStudentMessage(
                "Unable to verify the session. Please check your connection.",
                "error"
            );

        }


    } finally {

        validatingSession = false;

    }

}


// Submit student attendance

studentAttendanceForm.addEventListener(
    "submit",
    async event => {

        event.preventDefault();


        if (
            submittingAttendance ||
            attendanceCompleted ||
            !sessionAvailable
        ) {

            return;

        }


        const fullName = studentName.value.trim();

        const id = studentId.value.trim().toUpperCase();


        if (
            fullName.length < 2 ||
            fullName.length > 150
        ) {

            showStudentMessage(
                "Please enter a valid full name.",
                "error"
            );

            return;

        }


        if (!/^[A-Z0-9]{1,30}$/.test(id)) {

            showStudentMessage(
                "Please enter a valid student ID.",
                "error"
            );

            return;

        }


        submittingAttendance = true;

        submitAttendanceButton.disabled = true;

        submitAttendanceButton.textContent =
            "Submitting...";

        studentFormMessage.textContent = "";


        try {

            const { data, error } = await supabaseClient.rpc(

                "submit_attendance",

                {

                    p_token: attendanceToken,

                    p_student_name: fullName,

                    p_student_id: id

                }

            );


            if (error) {

                throw error;

            }


            if (!data.success) {

                showStudentMessage(
                    data.message,
                    "error"
                );

                return;

            }


            attendanceCompleted = true;

            sessionAvailable = false;

            stopAttendanceTimers();

            studentAttendanceForm.reset();

            showAttendanceState("success");


        } catch (error) {

            console.error(
                "Attendance submission failed:",
                error
            );

            showStudentMessage(
                "Unable to record attendance. Please try again.",
                "error"
            );


        } finally {

            submittingAttendance = false;

            submitAttendanceButton.disabled =
                attendanceCompleted || !sessionAvailable;

            submitAttendanceButton.textContent =
                "Confirm Attendance";


            if (!attendanceCompleted && sessionAvailable) {

                validateAttendanceSession(false);

            }

        }

    }
);


// Initialize attendance page

validateAttendanceSession();