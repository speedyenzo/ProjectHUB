const Mailgen = require("mailgen");
const nodemailer = require("nodemailer");

const sendEmail = async (options) => {
  const mailGenerator = new Mailgen({
    theme: "default",
    product: {
      name: "ProjectHUB",
      link: "https://projecthub.tech",
    },
  });

  const emailTextual = mailGenerator.generatePlaintext(options.content);
  const emailHtml = mailGenerator.generate(options.content);

  const transporter = nodemailer.createTransport({
    host: process.env.MAILTRAP_HOST,
    port: process.env.MAILTRAP_PORT,
    auth: {
      user: process.env.MAILTRAP_USER,
      pass: process.env.MAILTRAP_PASS,
    },
  });

  const mail = {
    from: "arkajit@example.com",
    to: options.email,
    subject: options.subject,
    text: emailTextual,
    html: emailHtml,
  };

  try {
    await transporter.sendMail(mail);
  } catch (err) {
    console.log("fatal : Email service failure !");
  }
};

const EmailVerificationMail = (username, URL) => {
  return {
    body: {
      name: username,
      intro: "Welcome to ProjectHUB.",
      action: {
        instructions: "To Verify your email click the button below.",
        button: {
          color: "#fb8d2b",
          text: "Verify",
          link: URL,
        },
      },
      outro:
        'Need help contact us at "testemail@test.test" or reply to this email',
    },
  };
};

const PasswordResetMail = (username, URL) => {
  return {
    body: {
      name: username,
      intro: "Password Reset",
      action: {
        instructions: "To Reset your password click the button below.",
        button: {
          color: "#fb8d2b",
          text: "Reset",
          link: URL,
        },
      },
      outro:
        'Need help contact us at "testemail@test.test" or reply to this email',
    },
  };
};

module.exports = { EmailVerificationMail, PasswordResetMail, sendEmail };
