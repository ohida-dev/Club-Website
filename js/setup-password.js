// Password setup elements

const setupLoading =
    document.getElementById("setup-loading");

const setupInvalid =
    document.getElementById("setup-invalid");

const setupContent =
    document.getElementById("setup-content");

const setupSuccess =
    document.getElementById("setup-success");

const setupInvalidMessage =
    document.getElementById("setup-invalid-message");

const setupUserEmail =
    document.getElementById("setup-user-email");

const setupPasswordForm =
    document.getElementById("setup-password-form");

const newPassword =
    document.getElementById("new-password");

const confirmPassword =
    document.getElementById("confirm-password");

const showSetupPassword =
    document.getElementById("show-setup-password");

const setupMessage =
    document.getElementById("setup-message");

const setupSubmitButton =
    document.getElementById("setup-submit-button");


// Separate authentication client for invitations

const invitationClient = window.supabase.createClient(

    SUPABASE_URL,

    SUPABASE_KEY,

    {

        auth: {

            persistSession: false,

            autoRefreshToken: false,

            detectSessionInUrl: false,

            storageKey: "coolkidz-invitation-auth"

        }

    }

);


// Application state

let verifiedInvitationUser = null;

let passwordSubmitting = false;


// Display feedback

function showSetupMessage(message, type) {

    setupMessage.textContent = message;

    setupMessage.className = `message-${type}`;

}


// Display invalid invitation state

function showInvalidInvitation(message) {

    setupLoading.hidden = true;

    setupContent.hidden = true;

    setupSuccess.hidden = true;

    setupInvalid.hidden = false;

    setupInvalidMessage.textContent = message;

}


// Show or hide passwords

showSetupPassword.addEventListener("change", () => {

    const inputType = showSetupPassword.checked

        ? "text"

        : "password";


    newPassword.type = inputType;

    confirmPassword.type = inputType;

});


// Verify the invitation

async function initializePasswordSetup() {

    try {

        const parameters =
            new URLSearchParams(window.location.search);

        const tokenHash =
            parameters.get("token_hash");

        const invitationType =
            parameters.get("type");


        // Require an actual invitation token

        if (!tokenHash || invitationType !== "invite") {

            showInvalidInvitation(

                "Please open this page using your email invitation."

            );

            return;

        }


        // Remove the token from the browser address bar

        window.history.replaceState(

            null,

            "",

            window.location.pathname

        );


        // Verify the one-time invitation token

        const { data, error } =
            await invitationClient.auth.verifyOtp({

                token_hash: tokenHash,

                type: "invite"

            });


        if (error || !data.user || !data.session) {

            showInvalidInvitation(

                "This invitation is invalid, expired or already used. Please contact the club owner."

            );

            return;

        }


        // Verify administrator membership

        const { data: admin, error: adminError } =
            await invitationClient

                .from("admins")

                .select("user_id, full_name, role")

                .eq("user_id", data.user.id)

                .maybeSingle();


        if (adminError) {

            throw adminError;

        }


        if (!admin || admin.role !== "admin") {

            await invitationClient.auth.signOut({

                scope: "local"

            });


            showInvalidInvitation(

                "This account does not have a valid administrator invitation."

            );

            return;

        }


        verifiedInvitationUser = data.user.id;


        setupUserEmail.textContent =
            data.user.email;


        setupLoading.hidden = true;

        setupContent.hidden = false;


    } catch (error) {

        console.error(
            "Invitation verification failed:",
            error
        );


        showInvalidInvitation(

            "Unable to verify your invitation. Please contact the club owner."

        );

    }

}


// Validate password requirements

function validateNewPassword(password) {

    if (password.length < 8) {

        return "Your password must contain at least 8 characters.";

    }

    if (new TextEncoder().encode(password).length > 72) {

        return "Your password is too long.";

    }

    if (!/[A-Z]/.test(password)) {

        return "Include at least one uppercase letter.";

    }

    if (!/[a-z]/.test(password)) {

        return "Include at least one lowercase letter.";

    }

    if (!/[0-9]/.test(password)) {

        return "Include at least one number.";

    }

    return null;

}


// Create administrator password

setupPasswordForm.addEventListener("submit", async event => {

    event.preventDefault();


    if (!verifiedInvitationUser || passwordSubmitting) {

        return;

    }


    const password = newPassword.value;

    const confirmation = confirmPassword.value;


    const validationError =
        validateNewPassword(password);


    if (validationError) {

        showSetupMessage(validationError, "error");

        return;

    }


    if (password !== confirmation) {

        showSetupMessage(

            "Your passwords do not match.",

            "error"

        );

        return;

    }


    passwordSubmitting = true;

    setupSubmitButton.disabled = true;

    setupSubmitButton.textContent = "Creating password...";

    setupMessage.textContent = "";


    try {

        // Verify the invitation session again

        const { data, error: userError } =
            await invitationClient.auth.getUser();


        if (
            userError ||
            !data.user ||
            data.user.id !== verifiedInvitationUser
        ) {

            throw new Error(

                "Your invitation session has expired."

            );

        }


        // Ensure administrator access still exists

        const { data: admin, error: adminError } =
            await invitationClient

                .from("admins")

                .select("user_id, role")

                .eq("user_id", verifiedInvitationUser)

                .maybeSingle();


        if (adminError || !admin || admin.role !== "admin") {

            throw new Error(

                "Your administrator access is no longer valid."

            );

        }


        // Update password

        const { error } =
            await invitationClient.auth.updateUser({

                password: password

            });


        if (error) {

            throw error;

        }


        // Clear the invitation session

        verifiedInvitationUser = null;

        setupPasswordForm.reset();

        setupContent.hidden = true;

        setupSuccess.hidden = false;


        const { error: signOutError } =
            await invitationClient.auth.signOut({

                scope: "local"

            });


        if (signOutError) {

            console.error(

                "Invitation session cleanup failed:",

                signOutError

            );

        }


    } catch (error) {

        console.error("Password setup failed:", error);

        showSetupMessage(

            error.message || "Unable to create your password.",

            "error"

        );


    } finally {

        passwordSubmitting = false;

        setupSubmitButton.disabled = false;

        setupSubmitButton.textContent = "Create Password →";

    }

});


// Initialize password setup

initializePasswordSetup();