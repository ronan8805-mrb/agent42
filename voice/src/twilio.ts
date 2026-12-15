// The few Twilio REST calls the voice server needs. No SDK: plain fetch with basic auth.

export interface Phone {
  redirect(callSid: string, url: string): Promise<void>;
  hangup(callSid: string): Promise<void>;
  startRecording(callSid: string, callbackUrl: string): Promise<void>;
  dial(args: { to: string; from: string; url: string; statusCallback: string }): Promise<string>;
  fetchRecording(recordingUrl: string): Promise<Response>;
  /** Recordings created on or before this day (YYYY-MM-DD), oldest pages included. */
  listRecordingsBefore(day: string): Promise<{ sid: string; created: Date }[]>;
  deleteRecording(sid: string): Promise<void>;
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
        // Answering machines get a short message after the beep instead of a conversation.
        MachineDetection: "DetectMessageEnd",
        MachineDetectionTimeout: "8",
      });
      return String(d.sid);
    },
    fetchRecording(recordingUrl) {
      return fetch(`${recordingUrl}.mp3`, { headers: { Authorization: auth } });
    },
    async listRecordingsBefore(day) {
      const out: { sid: string; created: Date }[] = [];
      let url: string | null = `${base}/Recordings.json?${encodeURIComponent("DateCreated<")}=${day}&PageSize=1000`;
      for (let page = 0; url && page < 50; page++) {
        const res = await fetch(url, { headers: { Authorization: auth } });
        const data = (await res.json().catch(() => ({}))) as { recordings?: { sid: string; date_created: string }[]; next_page_uri?: string | null; message?: string };
        if (!res.ok) throw new Error(`Twilio recordings list: ${data.message ?? res.status}`);
        for (const r of data.recordings ?? []) out.push({ sid: r.sid, created: new Date(r.date_created) });
        url = data.next_page_uri ? `https://api.twilio.com${data.next_page_uri}` : null;
      }
      return out;
    },
    async deleteRecording(sid) {
      const res = await fetch(`${base}/Recordings/${sid}.json`, { method: "DELETE", headers: { Authorization: auth } });
      if (!res.ok && res.status !== 404) throw new Error(`Twilio delete ${sid}: ${res.status}`);
    },
  };
}
