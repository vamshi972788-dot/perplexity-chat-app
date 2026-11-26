const resendApiUrl = "https://api.resend.com/emails";

export async function sendEmail({to,subject,html,text}){
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL;

    if (!apiKey || !from) {
        throw new Error("Email service is not configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL.");
    }

    const response = await fetch(resendApiUrl, {
        method: "POST",
        headers: {
            Authorization: ["Bearer", apiKey].join(" "),
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            from,
            to: [to],
            subject,
            html,
            ...(text ? {text} : {})
        }),
        signal: AbortSignal.timeout(15000)
    });

    const result = await response.json().catch(() => null);

    if (!response.ok) {
        const reason = result?.message || result?.name || "Unknown provider error";
        throw new Error(`Resend API request failed (${response.status}): ${reason}`);
    }

    console.log("Verification email accepted by Resend:", result?.id || "ID unavailable");
}
