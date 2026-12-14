import Notification from "../models/Notification.js";

// sendNotification — creates an in-app notification. Messages must NOT contain
// sensitive medical details — they are status pointers only.
export const sendNotification = async ({
  recipient,
  type,
  title,
  message,
  link = "",
  relatedResource = null,
  createdBy = null,
}) => {
  try {
    return await Notification.create({
      recipient,
      type,
      title,
      message,
      link,
      relatedResource,
      createdBy,
    });
  } catch (e) {
    console.error("[NOTIFY FAILURE]", e.message);
    return null;
  }
};

// sendToMany — fan-out to several recipients (e.g. all hospital staff).
export const sendToMany = async (recipients, payload) => {
  const ops = recipients.map((r) =>
    sendNotification({ recipient: r, ...payload }),
  );
  return Promise.all(ops);
};

export default sendNotification;
