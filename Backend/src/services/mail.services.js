const googleTokenUrl = "https://oauth2.googleapis.com/token";
const gmailSendUrl = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";

function assertSafeHeader(value, name){
    if (!value || /[\r\n]/.test(value)) {
        throw new Error(`Invalid email ${name}.`);
    }
}

function encodeBase64Url(value){
    return Buffer.from(value, "utf8")
        .toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}

async function getAccessToken(){
    const {GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN} = process.env;

    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) {
        throw new Error("Email service is not configured. Set the Google OAuth client and refresh token.");
    }

    const response = await fetch(googleTokenUrl, {
        method: "POST",
        headers: {"Content-Type": "application/x-www-form-urlencoded"},
        body: new URLSearchParams({
            client_id: GOOGLE_CLIENT_ID,
            client_secret: GOOGLE_CLIENT_SECRET,
            refresh_token: GOOGLE_REFRESH_TOKEN,
            grant_type: "refresh_token"
        }),
        signal: AbortSignal.timeout(15000)
    });

    const result = await response.json().catch(() => null);

    if (!response.ok || !result?.access_token) {
        throw new Error(`Google OAuth token request failed (${response.status}): ${result?.error_description || result?.error || "No access token returned"}`);
    }

    return result.access_token;
}

export async function sendEmail({to,subject,html,text}){
    const from = process.env.GOOGLE_USER;
    assertSafeHeader(from, "sender");
    assertSafeHeader(to, "recipient");
    assertSafeHeader(subject, "subject");

    const token = await getAccessToken();
    const encodedSubject = Buffer.from(subject, "utf8").toString("base64");
    const body = text
        ? `Content-Type: multipart/alternative; boundary="email-boundary"\r\n\r\n--email-boundary\r\nContent-Type: text/plain; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${Buffer.from(text, "utf8").toString("base64")}\r\n--email-boundary\r\nContent-Type: text/html; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${Buffer.from(html, "utf8").toString("base64")}\r\n--email-boundary--`
        : `Content-Type: text/html; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${Buffer.from(html, "utf8").toString("base64")}`;
    const message = [
        `From: ${from}`,
        `To: ${to}`,
        `Subject: =?UTF-8?B?${encodedSubject}?=`,
        "MIME-Version: 1.0",
        body
    ].join("\r\n");

    const response = await fetch(gmailSendUrl, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({raw: encodeBase64Url(message)}),
        signal: AbortSignal.timeout(15000)
    });
    const result = await response.json().catch(() => null);

    if (!response.ok) {
        const reason = result?.error?.message || "Unknown Gmail API error";
        throw new Error(`Gmail API request failed (${response.status}): ${reason}`);
    }

    console.log("Verification email accepted by Gmail:", result?.id || "ID unavailable");
}
