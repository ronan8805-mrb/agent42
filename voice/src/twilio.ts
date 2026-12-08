// The few Twilio REST calls the voice server needs. No SDK: plain fetch with basic auth.

export interface Phone {
  redirect(callSid: string, url: string): Promise<void>;
  hangup(callSid: string): Promise<void>;
  startRecording(callSid: string, callbackUrl: string): Promise<void>;
  dial(args: { to: string; from: string; url: string; statusCallback: string }): Promise<string>;
  fetchRecording(recordingUrl: string): Promise<Response>;
}

export function twilioPhone(sid: string, token: string): Phone {
  const base = `https://api.twilio.com/2010-04-01/Accounts/${sid}`;
  const auth = "Basic " + Buffer.from(`${sid}:${token}`).toString("base64");
  async function post(path: string, form: Record<string, string | string[]>) {
    const body = new URLSearchParams();
    for (const [k, v] of Object.entries(form)) for (const x of [v].flat()) body.append(k, x);
    const res = await fetch(`${base}${path}`, { method: "POST", headers: { Authorization: auth, "Content-Type": "application/x-www-form-urlencoded" }, body });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) throw new Error(`Twilio ${path}: ${data.message ?? res.status}`);
    return data;
  }
  return {
    async redirect(callSid, url) {
      await post(`/Calls/${callSid}.json`, { Url: url, Method: "POST" });
    },
    async hangup(callSid) {
      await post(`/Calls/${callSid}.json`, { Status: "completed" });
    },
    async startRecording(callSid, callbackUrl) {
      await post(`/Calls/${callSid}/Recordings.json`, {
        RecordingStatusCallback: callbackUrl,
        RecordingStatusCallbackEvent: "completed",
        RecordingStatusCallbackMethod: "POST",
      });
    },
    async dial({ to, from, url, statusCallback }) {
      const d = await post(`/Calls.json`, {
        To: to, From: from, Url: url, Method: "POST",
        StatusCallback: statusCallback, StatusCallbackMethod: "POST",
        StatusCallbackEvent: ["completed"],
        Timeout: "25",
      });
      return String(d.sid);
    },
    fetchRecording(recordingUrl) {
      return fetch(`${recordingUrl}.mp3`, { headers: { Authorization: auth } });
    },
  };
}
