"use client";

type GoogleCredentialResponse = {
  credential: string;
};

type GoogleIdentity = {
  initialize: (options: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  renderButton: (element: HTMLElement, options: Record<string, string>) => void;
};

type GoogleWindow = Window & {
  google?: { accounts?: { id?: GoogleIdentity } };
};

let initializedClientId: string | null = null;
let credentialHandler: ((credential: string) => void) | null = null;
let scriptPromise: Promise<GoogleIdentity | null> | null = null;

const getGoogleIdentity = () =>
  (window as GoogleWindow).google?.accounts?.id ?? null;

const loadGoogleIdentity = () => {
  const loadedIdentity = getGoogleIdentity();
  if (loadedIdentity) return Promise.resolve(loadedIdentity);

  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve) => {
    const existingScript = document.getElementById("google-identity-script");

    if (existingScript) {
      existingScript.addEventListener(
        "load",
        () => resolve(getGoogleIdentity()),
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.id = "google-identity-script";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(getGoogleIdentity());
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });

  return scriptPromise;
};

export const renderGoogleSignInButton = async ({
  clientId,
  element,
  onCredential,
  options,
}: {
  clientId: string;
  element: HTMLElement;
  onCredential: (credential: string) => void;
  options: Record<string, string>;
}) => {
  credentialHandler = onCredential;

  const googleIdentity = await loadGoogleIdentity();
  if (!googleIdentity) return;

  if (initializedClientId !== clientId) {
    googleIdentity.initialize({
      client_id: clientId,
      callback: (response) => {
        credentialHandler?.(response.credential);
      },
    });
    initializedClientId = clientId;
  }

  element.innerHTML = "";
  googleIdentity.renderButton(element, options);
};
