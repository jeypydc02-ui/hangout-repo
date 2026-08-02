const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

const YOUR_NAME = process.env.YOUR_NAME || 'JP';

// Same palette as the web page (public/style.css :root)
const COLORS = {
  sky: '#CDEBFF',
  mint: '#D4F5E3',
  sun: '#FFE9A8',
  coral: '#FF8A73',
  deepCoral: '#E85D3F',
  ink: '#2E3A45',
};

function baseWrapper(title, bodyHtml) {
  return `
  <div style="font-family: 'Segoe UI', sans-serif; background:linear-gradient(135deg, ${COLORS.sky} 0%, ${COLORS.mint} 55%, ${COLORS.sun} 100%); padding:32px;">
    <div style="max-width:480px;margin:0 auto;background:rgba(255,255,255,0.92);border-radius:20px;padding:32px;box-shadow:0 20px 45px -15px rgba(0,0,0,0.15);border:1px solid rgba(255,255,255,0.7);">
      <h2 style="color:${COLORS.deepCoral};margin-top:0;font-family:Georgia, 'Times New Roman', serif;">${title}</h2>
      ${bodyHtml}
      <p style="margin-top:28px;font-size:13px;color:#8A94A0;">— Sent automatically from ${YOUR_NAME}'s hangout invite page</p>
    </div>
  </div>`;
}

// Free OpenStreetMap-based static map image — no API key required.
function mapEmbedHtml(lat, lng, place) {
  if (lat === undefined || lat === null || lng === undefined || lng === null) return '';

  const staticMapUrl = `https://staticmap.openstreetmap.de/staticmap.php?center=${lat},${lng}&zoom=15&size=560x260&maptype=mapnik&markers=${lat},${lng},lightblue1`;
  const bigMapUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
  const caption = place ? place : `${lat}, ${lng}`;

  return `
    <a href="${bigMapUrl}" target="_blank" style="text-decoration:none;">
      <img src="${staticMapUrl}" alt="Map of ${caption}" width="560" style="width:100%;max-width:560px;border-radius:14px;border:2px solid #E5E9ED;display:block;margin-top:14px;" />
    </a>
    <p style="margin:8px 0 0;font-size:12px;color:#8A94A0;">📍 ${caption} — <a href="${bigMapUrl}" target="_blank" style="color:${COLORS.deepCoral};">Open in Maps</a></p>`;
}

// 1. Sent to the person who submitted, right after they submit
async function sendSubmissionReceived(submission) {
  const html = baseWrapper(
    "We got your hangout request! 🎉",
    `<p>Hi ${submission.name},</p>
     <p>Thanks for filling out the hangout invite! Here's what you submitted:</p>
     <ul style="line-height:1.8;">
       <li><b>Date:</b> ${submission.date}</li>
       <li><b>Time:</b> ${submission.time}</li>
       <li><b>Activity:</b> ${submission.activity}</li>
       <li><b>Place:</b> ${submission.place || 'TBD'}</li>
     </ul>
     ${mapEmbedHtml(submission.lat, submission.lng, submission.place)}
     <p>${YOUR_NAME} will review it and you'll get an email once it's accepted or declined. 💛</p>`
  );

  await transporter.sendMail({
    from: `"${YOUR_NAME}" <${process.env.GMAIL_USER}>`,
    to: submission.email,
    subject: "We got your hangout request! 🎉",
    html,
  });
}

// 2. Sent to the admin (you), notifying that a new submission came in
async function sendAdminNewSubmissionAlert(submission) {
  const html = baseWrapper(
    "New hangout request submitted",
    `<p><b>${submission.name}</b> (${submission.email}) just submitted a hangout request:</p>
     <ul style="line-height:1.8;">
       <li><b>Date:</b> ${submission.date}</li>
       <li><b>Time:</b> ${submission.time}</li>
       <li><b>Activity:</b> ${submission.activity}</li>
       <li><b>Place:</b> ${submission.place || 'TBD'}</li>
     </ul>
     ${mapEmbedHtml(submission.lat, submission.lng, submission.place)}
     <p>Go to your admin dashboard to accept or decline.</p>`
  );

  await transporter.sendMail({
    from: `"Hangout App" <${process.env.GMAIL_USER}>`,
    to: process.env.ADMIN_EMAIL,
    subject: `New hangout request from ${submission.name}`,
    html,
  });
}

// 3. Sent to the person who submitted, once admin accepts or declines
async function sendDecisionEmail(submission) {
  const isAccepted = submission.status === 'accepted';
  const title = isAccepted ? "It's a yes! 🎉" : "About your hangout request";
  const statusLine = isAccepted
    ? `<p style="color:#3AA76D;font-weight:600;">${YOUR_NAME} accepted your hangout request!</p>`
    : `<p style="color:${COLORS.deepCoral};font-weight:600;">${YOUR_NAME} isn't able to make it this time.</p>`;

  const messageBlock = submission.responseMessage
    ? `<div style="background:#FFF9F0;border-left:4px solid ${COLORS.coral};padding:12px 16px;margin:16px 0;border-radius:8px;">
         <p style="margin:0;font-style:italic;">"${submission.responseMessage}"</p>
       </div>`
    : '';

  const html = baseWrapper(
    title,
    `<p>Hi ${submission.name},</p>
     ${statusLine}
     ${messageBlock}
     <ul style="line-height:1.8;">
       <li><b>Date:</b> ${submission.date}</li>
       <li><b>Time:</b> ${submission.time}</li>
       <li><b>Activity:</b> ${submission.activity}</li>
       <li><b>Place:</b> ${submission.place || 'TBD'}</li>
     </ul>
     ${mapEmbedHtml(submission.lat, submission.lng, submission.place)}`
  );

  await transporter.sendMail({
    from: `"${YOUR_NAME}" <${process.env.GMAIL_USER}>`,
    to: submission.email,
    subject: title,
    html,
  });
}

module.exports = {
  sendSubmissionReceived,
  sendAdminNewSubmissionAlert,
  sendDecisionEmail,
};
