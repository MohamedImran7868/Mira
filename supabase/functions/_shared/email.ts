const FROM = "Mira <team@mirahub.me>";

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (character) => ESCAPES[character]);

/** Sends an email through Resend, and returns whether Resend accepted it. */
export const sendEmail = async (
  email: { to: string; subject: string; html: string },
): Promise<boolean> => {
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: FROM, ...email }),
    });
    if (!response.ok) {
      console.error("Resend refused the email:", response.status);
    }
    return response.ok;
  } catch (err) {
    console.error("Email sending failed:", err);
    return false;
  }
};

export const feedbackEmail = (
  { name, title }: { name: string; title: string },
): string =>
  `
<head>
  <meta charset="UTF-8" />
  <title>Feedback Received | MIRA</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      background-color: #f9fafb;
      padding: 20px;
      color: #333;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 30px;
    }
    .logo {
      text-align: center;
      margin-bottom: 20px;
    }
    .logo img {
      max-width: 120px;
      height: auto;
    }
    h2 {
      color: #1f2937;
      margin-bottom: 10px;
      text-align: center;
    }
    .message {
      font-size: 15px;
      line-height: 1.6;
    }
    .footer {
      font-size: 12px;
      color: #94a3b8;
      text-align: center;
      border-top: 1px solid #e5e7eb;
      margin-top: 30px;
      padding-top: 20px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="logo">
      <img
        src="https://cdn.jsdelivr.net/gh/MohamedImran7868/Mira/src/assets/Logo.png"
        alt="MIRA Logo"
        width="120"
        style="display: block; margin: 0 auto"
      />
    </div>

    <h2>Thank You for Your Feedback</h2>

    <p class="message">
      Hello ${escapeHtml(name)}, <br /><br />
      We’ve received your feedback titled "${escapeHtml(title)}" and appreciate you taking the time to share
      your thoughts with us. Your input helps us improve MIRA and better serve
      our users. <br /><br />
      If you requested a response or follow-up, a member of our team will get
      back to you shortly.
    </p>

    <p class="message">
      In the meantime, feel free to continue exploring MIRA or visit our
      website for more resources.
    </p>

    <p class="message">
      With gratitude, <br />
      <strong>The MIRA Team</strong>
    </p>

    <div class="footer">
      <p>© 2025 MIRA. All rights reserved.</p>
      <p>
        <a
          href="https://www.mirahub.me"
          style="color: #94a3b8; text-decoration: none"
          >mirahub.me</a
        >
      </p>
    </div>
  </div>
</body>
`;

export const invitationEmail = (
  { email, password, loginUrl }: {
    email: string;
    password: string;
    loginUrl: string;
  },
): string =>
  `
<head>
  <meta charset="UTF-8" />
  <title>MIRA Admin Invitation</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      background-color: #f9fafb;
      padding: 20px;
      color: #333;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 30px;
    }
    .logo {
      text-align: center;
      margin-bottom: 20px;
    }
    .logo img {
      max-width: 140px;
      height: auto;
    }
    h1 {
      color: #1f2937;
      text-align: center;
      margin-bottom: 5px;
    }
    p.subtitle {
      text-align: center;
      color: #6b7280;
      margin-top: 0;
      margin-bottom: 20px;
    }
    .button {
      display: inline-block;
      background-color: #4f46e5;
      color: #ffffff;
      padding: 12px 24px;
      text-decoration: none;
      border-radius: 6px;
      font-weight: 600;
      margin: 20px 0;
    }
    .credentials {
      background-color: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 14px;
      font-family: monospace;
      margin: 20px 0;
      color: #1e293b;
    }
    .note {
      background-color: #fff7ed;
      border-left: 4px solid #f97316;
      padding: 12px;
      margin: 20px 0;
      font-size: 14px;
    }
    .footer {
      font-size: 12px;
      color: #94a3b8;
      text-align: center;
      border-top: 1px solid #e5e7eb;
      margin-top: 30px;
      padding-top: 20px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="logo">
      <img
        src="https://cdn.jsdelivr.net/gh/MohamedImran7868/Mira/src/assets/Logo.png"
        alt="MIRA Logo"
        width="120"
        style="display: block; margin: 0 auto;"
      />
    </div>

    <h1>You're Invited as an Admin</h1>
    <p class="subtitle">Welcome to the MIRA team!</p>

    <p>Hello,</p>
    <p>
      You've been invited to join <strong>MIRA</strong> as an administrator.
      Use the credentials below to log in and access the admin dashboard.
    </p>

    <div class="credentials">
      <p><strong>Temporary Credentials:</strong></p>
      <p>Email: <strong>${escapeHtml(email)}</strong></p>
      <p>Password: <strong>${escapeHtml(password)}</strong></p>
    </div>

    <p style="text-align: center">
      <a href="${escapeHtml(loginUrl)}" class="button" style="color: #ffffff">Access Admin Dashboard</a>
    </p>

    <div class="note">
      <p>
        <strong>Important:</strong> This invite is valid for 24 hours. If it
        expires, request a new invitation from an existing admin.
      </p>
    </div>

    <h3 style="margin-bottom: 10px">Next Steps:</h3>
    <ol style="padding-left: 20px">
      <li>Click the button above to log in</li>
      <li>Complete your profile</li>
      <li>Begin managing the MIRA platform</li>
    </ol>

    <p>See you inside,<br /><strong>The MIRA Team</strong></p>

    <div class="footer">
      <p>© 2025 MIRA. All rights reserved.</p>
      <p>
        <a
          href="https://www.mirahub.me"
          style="color: #94a3b8; text-decoration: none"
          >Visit our website</a
        >
      </p>
      <p>
        This email was sent to ${escapeHtml(email)} because you were invited as an
        administrator for MIRA.
      </p>
    </div>
  </div>
</body>
`;
