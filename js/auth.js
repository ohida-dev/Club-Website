// Select login elements

const loginForm = document.getElementById("login-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("login-button");
const loginMessage = document.getElementById("login-message");
const togglePassword = document.getElementById("toggle-password");


// Show or hide password

togglePassword.addEventListener("click", () => {

    const isHidden = passwordInput.type === "password";

    passwordInput.type = isHidden ? "text" : "password";

    togglePassword.textContent = isHidden ? "Hide" : "Show";

    togglePassword.setAttribute(
        "aria-pressed",
        String(isHidden)
    );

    togglePassword.setAttribute(
        "aria-label",
        isHidden ? "Hide password" : "Show password"
    );

});


// Display login messages

function showLoginMessage(message, type) {

    loginMessage.textContent = message;

    loginMessage.className = `login-message ${type}`;

    loginMessage.hidden = false;

}


// Check administrator authorization

async function getAdminProfile(userId) {

    const { data, error } = await supabaseClient
        .from("admins")
        .select("user_id, full_name")
        .eq("user_id", userId)
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data;

}


// Handle login

loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    loginMessage.hidden = true;

    const email = emailInput.value.trim();

    const password = passwordInput.value;

    loginButton.disabled = true;

    loginButton.textContent = "Signing in...";

    try {

        // Authenticate user

        const { data, error } = await supabaseClient.auth
            .signInWithPassword({
                email: email,
                password: password
            });

        if (error) {

            showLoginMessage(
                "Unable to sign in. Check your credentials.",
                "error"
            );

            return;

        }


        // Verify administrator permissions

        const admin = await getAdminProfile(data.user.id);

        if (!admin) {

            await supabaseClient.auth.signOut();

            showLoginMessage(
                "Access denied. You are not an authorized administrator.",
                "error"
            );

            return;

        }


        // Successful login

        showLoginMessage(
            "Login successful. Redirecting...",
            "success"
        );

        window.location.replace("dashboard.html");

    } catch (error) {

        console.error("Login failed:", error);

        await supabaseClient.auth.signOut();

        showLoginMessage(
            "Something went wrong. Please try again.",
            "error"
        );

    } finally {

        loginButton.disabled = false;

        loginButton.textContent = "Sign In →";

    }

});


// Check whether an administrator is already logged in

async function checkExistingSession() {

    loginButton.disabled = true;

    try {

        const { data, error } = await supabaseClient.auth.getUser();

        if (error || !data.user) {
            return;
        }

        const admin = await getAdminProfile(data.user.id);

        if (admin) {

            window.location.replace("dashboard.html");

        } else {

            await supabaseClient.auth.signOut();

        }

    } catch (error) {

        console.error("Session check failed:", error);

    } finally {

        loginButton.disabled = false;

    }

}

checkExistingSession();