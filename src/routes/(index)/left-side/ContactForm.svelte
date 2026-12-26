<script lang="ts">
import Lazy from '#/components/Lazy.svelte';
import { browser } from '$app/env';
import AlertEmail from './AlertEmail.svelte';

let email: string = $state('');
let name: string = $state('');
let message: string = $state('');
let mailForm: HTMLElement | undefined = $state();
let spinner: HTMLElement | undefined = $state();

let showAlert: boolean = $state(false);
let alertMsg: string = $state('');
let alertType: string = $state('error');

const showAlertElement = (msg: string, type: string) => {
  showAlert = true;
  alertMsg = msg;
  alertType = type;
};

const setLoadEmail = (isSending = true) => {
  if (isSending) {
    if (mailForm) {
      mailForm.style.display = 'none';
    }
    if (spinner) {
      spinner.style.display = 'inline-block';
    }
  } else {
    if (mailForm) {
      mailForm.style.display = 'block';
    }
    if (spinner) {
      spinner.style.display = 'none';
    }
  }
};

const isValidEmail = (val: string) =>
  /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/.test(
    val.trim().toLowerCase()
  );

const resetCaptcha = () => {
  (document.querySelector('cap-widget') as unknown as { reset: () => void })?.reset();
};

const submitEmail = async (event: Event) => {
  event.preventDefault();
  const capToken = (document?.querySelector('form input[name="cap-token"]') as HTMLInputElement)?.value;

  const trimmedEmail = email.trim();
  const trimmedName = name.trim();
  const trimmedMessage = message.trim();

  if (!trimmedEmail || !trimmedMessage) {
    showAlertElement('Please fill in both email and message.', 'error');
    return;
  }
  if (!isValidEmail(trimmedEmail)) {
    showAlertElement('Please enter a valid email address.', 'error');
    return;
  }
  if (trimmedMessage.length < 10) {
    showAlertElement('Message is too short (minimum 10 characters).', 'error');
    return;
  }
  if (trimmedMessage.length > 2000) {
    showAlertElement('Message is too long (maximum 2000 characters).', 'error');
    return;
  }
  if (trimmedName.length > 150) {
    showAlertElement('Name is too long (maximum 150 characters).', 'error');
    return;
  }
  if (!capToken) {
    showAlertElement('Please complete the captcha verification first.', 'error');
    return;
  }

  const recentEmail = localStorage.getItem('recent-email');
  if (recentEmail) {
    const num = Number.isNaN(Number.parseInt(recentEmail, 10)) ? 0 : Number.parseInt(recentEmail, 10);
    if (num + 6e5 > Date.now()) {
      showAlertElement('You sent an email recently', 'error');
      return;
    }
  }

  setLoadEmail(true);
  const data = {
    email: trimmedEmail,
    name: trimmedName,
    message: trimmedMessage,
    capToken
  };

  try {
    const response = await fetch('/api/index/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    setLoadEmail(false);
    resetCaptcha();

    if (response.ok) {
      showAlertElement('Email sent!', 'success');
      localStorage.setItem('recent-email', Date.now().toString());
      email = '';
      name = '';
      message = '';
    } else {
      if (response.status === 400) {
        const errData = await response.json();
        showAlertElement(`Error: ${errData?.error}`, 'error');
        return;
      }
      if (response.status === 404) {
        showAlertElement('Error: api not found', 'error');
        return;
      }
      showAlertElement('Error: Something went wrong', 'error');
    }
  } catch (error) {
    setLoadEmail(false);
    resetCaptcha();
    showAlertElement(`Error: ${error}`, 'error');
  }
};


const initCaptcha = () => {
  if ((window as any).capMount) {
    (window as any).capMount();
  }
};
</script>

<section id="section-contact">
	<div class="ls-h mb-0">
		<h2 class="my-3">Contact form</h2>
	</div>
  <div id="ls-ct-fr" class="ls-ct-fr">
		<div bind:this={spinner} id="spinner" class="spinner spinner__1"></div>
		<AlertEmail bind:showAlert bind:msg={alertMsg} bind:type={alertType} />
    {#if browser}
      <Lazy>
        <form bind:this={mailForm} id="mail-form">
					<input bind:value={name} id="form-name" name="name" type="text" placeholder="Name" />
					<input bind:value={email} id="form-email" name="email" type="email" placeholder="Email" />
          <textarea
            bind:value={message}
            id="form-message"
            name="message"
            cols="30"
            rows="5"
            placeholder="Message"
          ></textarea>
				 <script src="/res/vendor/cap/cap.js" onload={() => { initCaptcha() }}></script>
          <cap-widget
            id="cap"
            data-cap-api-endpoint="/api/index/cap/"
          ></cap-widget>

          <button
            onclick={submitEmail}
            id="form-submit"
            type="submit"
            value="Send"
            class="btn-submit"
          ><i class="icon-paper-plane-o"></i>Send</button>
        </form>
      </Lazy>
    {:else}
      <form bind:this={mailForm} id="mail-form">
				<input bind:value={name} id="form-name" name="name" type="text" placeholder="Name" />
				<input bind:value={email} id="form-email" name="email" type="email" placeholder="Email" />
        <textarea
          bind:value={message}
          id="form-message"
          name="message"
          cols="30"
          rows="5"
          placeholder="Message"
        ></textarea>

        <button
          onclick={submitEmail}
          id="form-submit"
          type="submit"
          value="Send"
          class="btn-submit"
        ><i class="icon-paper-plane-o"></i>Send</button>
      </form>
    {/if}
  </div>
</section>
