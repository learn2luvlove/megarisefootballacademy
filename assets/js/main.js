/**
 * Megarise Football Academy - Main Interactive Script
 * Constitution Road, Kaduna, Nigeria
 * Phone: +2348036184788
 */

document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  initRegistrationForm();
  initPlayerRoster();
  initContactForm();
  initCurrentYear();
});

// Update Copyright Year
function initCurrentYear() {
  const yearEls = document.querySelectorAll('.current-year');
  const year = new Date().getFullYear();
  yearEls.forEach(el => el.textContent = year);
}

// Mobile Menu Navigation Toggle
function initMobileMenu() {
  const menuBtn = document.getElementById('mobileMenuBtn');
  const mobileNav = document.getElementById('mobileNav');
  const menuIcon = document.getElementById('menuIcon');

  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', () => {
      mobileNav.classList.toggle('hidden');
      if (menuIcon) {
        menuIcon.classList.toggle('fa-bars');
        menuIcon.classList.toggle('fa-xmark');
      }
    });

    // Close mobile menu on link click
    const navLinks = mobileNav.querySelectorAll('a');
    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        mobileNav.classList.add('hidden');
        if (menuIcon) {
          menuIcon.classList.add('fa-bars');
          menuIcon.classList.remove('fa-xmark');
        }
      });
    });
  }
}

// Google Sheets + Auto Email Web App endpoint (see GOOGLE_SHEETS_SETUP.md)
// Paste your deployed Google Apps Script Web App URL (ends in /exec) below:
const REGISTRATION_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxwV02XacLJNi8C0qYCZWfrmWuRyaluMbasLNGyJpHrGqzD8MfvCe2uSr2NGSSpnUaJ/exec';

// Global WhatsApp Direct Chat Helper
function openWhatsAppInquiry(message = '') {
  const phone = '2348036184788';
  const defaultText = "Hello Megarise Football Academy, I am inquiring about player trials and admissions at The Command Police Barracks, Kaduna.";
  const encoded = encodeURIComponent(message || defaultText);
  window.open(`https://wa.me/${phone}?text=${encoded}`, '_blank');
}

// Compress uploaded passport image on-device for fast mobile uploads
function compressPassportImage(file, maxSize = 600, quality = 0.82) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (evt) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width >= height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(evt.target.result);
      img.src = evt.target.result;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

// Compute player age and recommended academy squad from DOB
function getSquadFromDob(dobValue) {
  if (!dobValue) return { age: null, squad: 'Open / Special Assessment' };
  const dob = new Date(dobValue);
  if (isNaN(dob.getTime())) return { age: null, squad: 'Open / Special Assessment' };
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  let squad = 'Open / Special Assessment';
  if (age <= 13) squad = 'U-13 Juniors Squad';
  else if (age <= 15) squad = 'U-15 Cadets Squad';
  else if (age <= 17) squad = 'U-17 Elite Squad';
  return { age, squad };
}

// Send registration data to Google Sheets + Admin Email via Google Apps Script
async function submitRegistrationToGoogleSheet(payload) {
  if (!REGISTRATION_SCRIPT_URL || !REGISTRATION_SCRIPT_URL.startsWith('https://script.google.com/')) {
    return { status: 'not_configured' };
  }
  try {
    // Using text/plain avoids a CORS preflight OPTIONS request with Apps Script
    const response = await fetch(REGISTRATION_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    const text = await response.text();
    try {
      const json = JSON.parse(text);
      return json.status === 'success'
        ? { status: 'synced', photoUrl: json.photoUrl || '' }
        : { status: 'error', message: json.message || 'Server error' };
    } catch {
      return response.ok ? { status: 'synced' } : { status: 'error', message: 'Unexpected response' };
    }
  } catch (err) {
    console.warn('Online registration sync failed:', err);
    return { status: 'error', message: err.message || 'Network error' };
  }
}

// Player Registration System (Online & Official Paper Slip Generator)
function initRegistrationForm() {
  const form = document.getElementById('playerRegistrationForm');
  const photoInput = document.getElementById('passportPhotoInput');
  const photoPreview = document.getElementById('passportPhotoPreview');
  const previewPlaceholder = document.getElementById('previewPlaceholder');
  const dobInput = document.getElementById('dob');
  const squadNotice = document.getElementById('squadRecommendationNotice');
  const submitBtn = document.getElementById('regSubmitBtn');

  if (!form) return;

  // Handle Photo Preview (with automatic mobile-friendly compression)
  let currentPhotoDataUrl = '';
  if (photoInput) {
    photoInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      currentPhotoDataUrl = await compressPassportImage(file);
      if (currentPhotoDataUrl) {
        if (photoPreview) {
          photoPreview.src = currentPhotoDataUrl;
          photoPreview.classList.remove('hidden');
        }
        if (previewPlaceholder) {
          previewPlaceholder.classList.add('hidden');
        }
      }
    });
  }

  // Clear preview & squad badge on form reset
  form.addEventListener('reset', () => {
    currentPhotoDataUrl = '';
    if (photoPreview) {
      photoPreview.src = '#';
      photoPreview.classList.add('hidden');
    }
    if (previewPlaceholder) previewPlaceholder.classList.remove('hidden');
    if (squadNotice) squadNotice.classList.add('hidden');
  });

  // Calculate age & recommend squad
  if (dobInput && squadNotice) {
    dobInput.addEventListener('change', () => {
      const { age, squad } = getSquadFromDob(dobInput.value);
      if (age === null) return;
      squadNotice.innerHTML = `<span class="font-bold text-amber-400">Player Age: ${age} years</span> • Recommended: <span class="font-bold text-white bg-blue-900 px-2 py-0.5 rounded border border-amber-400/40">${squad}</span>`;
      squadNotice.classList.remove('hidden');
    });
  }

  // Handle Form Submission
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Check declaration checkbox
    const declarationCheck = document.getElementById('declarationCheck');
    if (declarationCheck && !declarationCheck.checked) {
      alert("Please confirm the Solemn Declaration before submitting.");
      return;
    }

    const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Submitting Registration...</span>';
    }

    const regId = 'MFA-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
    const dobValue = document.getElementById('dob').value;
    const { squad: recommendedSquad } = getSquadFromDob(dobValue);

    const formData = {
      regId,
      fullName: document.getElementById('fullName').value.trim(),
      dob: dobValue,
      sex: document.getElementById('sex').value,
      nationality: document.getElementById('nationality').value.trim() || 'Nigerian',
      height: document.getElementById('height').value.trim(),
      recommendedSquad,
      playingPosition: document.getElementById('playingPosition').value,
      specialFeatures: document.getElementById('specialFeatures').value.trim(),
      homeAddress: document.getElementById('homeAddress').value.trim(),
      fatherName: document.getElementById('fatherName').value.trim(),
      motherName: document.getElementById('motherName').value.trim(),
      guardianPhone: document.getElementById('guardianPhone') ? document.getElementById('guardianPhone').value.trim() : '',
      photoUrl: currentPhotoDataUrl || 'assets/images/logo.png',
      photoBase64: currentPhotoDataUrl || '',
      submittedAt: new Date().toLocaleDateString('en-GB')
    };

    // Save locally as backup
    try {
      const existing = JSON.parse(localStorage.getItem('megarise_registrations') || '[]');
      existing.unshift({ ...formData, photoBase64: undefined });
      localStorage.setItem('megarise_registrations', JSON.stringify(existing));
    } catch (err) {
      console.warn("Storage error:", err);
    }

    // Send to Google Sheets + Admin Email (when REGISTRATION_SCRIPT_URL is configured)
    const syncResult = await submitRegistrationToGoogleSheet(formData);

    // Populate Printable Slip
    populatePrintableSlip(formData);

    // Restore submit button
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnHtml;
    }

    // Show Success Modal with live sync status
    showRegistrationSuccessModal(formData, syncResult);
  });
}

// Escape HTML for safe rendering in printable slip
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Populate the official paper replica registration slip
function populatePrintableSlip(data) {
  const slipContainer = document.getElementById('printableRegistrationSlip');
  if (!slipContainer) return;

  const isDefaultLogo = !data.photoUrl || data.photoUrl === 'assets/images/logo.png';
  const safeName = escapeHtml(data.fullName);
  const safeDob = escapeHtml(data.dob);
  const safeSex = escapeHtml(data.sex);
  const safeNationality = escapeHtml(data.nationality);
  const safeHeight = escapeHtml(data.height || 'N/A');
  const safePosition = escapeHtml(data.playingPosition);
  const safeSpecial = escapeHtml(data.specialFeatures || 'None specified');
  const safeAddress = escapeHtml(data.homeAddress);
  const safeFather = escapeHtml(data.fatherName);
  const safeMother = escapeHtml(data.motherName);
  const safePhone = escapeHtml(data.guardianPhone || 'N/A');
  const safeRegId = escapeHtml(data.regId);
  const safeDate = escapeHtml(data.submittedAt);

  slipContainer.innerHTML = `
    <div style="font-family: Arial, sans-serif; max-width: 780px; margin: 0 auto; padding: 20px 24px; border: 2px solid #09172e; background: #ffffff; color: #111111; box-sizing: border-box;">
      <!-- Header -->
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #d4af37; padding-bottom: 12px; gap: 12px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <img src="assets/images/logo.png" alt="Megarise Crest" style="width: 78px; height: 78px; object-fit: contain;">
          <div>
            <h1 style="font-size: 21px; font-weight: 800; color: #09172e; margin: 0; text-transform: uppercase; letter-spacing: 0.4px;">MEGARISE FOOTBALL ACADEMY</h1>
            <p style="margin: 3px 0 0 0; font-size: 12px; color: #475569; font-weight: 600;">The Command Police Barracks, Along Constitution Road, Kaduna</p>
            <p style="margin: 2px 0 0 0; font-size: 11px; color: #b45309; font-weight: 700;">Affiliated with Kaduna FA • Phone: +234 803 618 4788</p>
            <p style="margin: 2px 0 0 0; font-size: 11px; color: #2563eb;">www.MegariseFootballAcademy.com</p>
          </div>
        </div>
        <div style="width: 102px; height: 120px; border: 2px dashed #94a3b8; display: flex; align-items: center; justify-content: center; text-align: center; overflow: hidden; background: #f8fafc; flex-shrink: 0;">
          ${isDefaultLogo
            ? `<div style="padding: 8px; text-align: center;"><img src="assets/images/logo.png" style="width: 58px; height: 58px; object-fit: contain; opacity: 0.45; display: block; margin: 0 auto 4px auto;"><span style="font-size: 9px; color: #64748b; font-weight: bold; text-transform: uppercase;">AFFIX PASSPORT<br>PHOTO</span></div>`
            : `<img src="${data.photoUrl}" style="width: 100%; height: 100%; object-fit: cover;">`}
        </div>
      </div>

      <div style="text-align: center; margin: 12px 0 8px 0;">
        <h2 style="font-size: 16px; font-weight: 800; text-decoration: underline; margin: 0; text-transform: uppercase; letter-spacing: 1px;">PLAYER REGISTRATION FORM</h2>
        <p style="font-style: italic; font-size: 11px; color: #64748b; margin: 3px 0 0 0;">Please complete all sections clearly.</p>
        <p style="font-size: 12px; font-weight: bold; color: #09172e; margin: 4px 0 0 0;">Application Ref: <span style="color: #b45309;">${safeRegId}</span> | Date: ${safeDate}</p>
      </div>

      <!-- Form Details Table -->
      <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 10px;">
        <tr>
          <td style="padding: 7px 4px; font-weight: bold; width: 24%;">Full Name:</td>
          <td style="padding: 7px 4px; border-bottom: 1px solid #475569;" colspan="3"><strong>${safeName}</strong></td>
        </tr>
        <tr>
          <td style="padding: 7px 4px; font-weight: bold;">Date of Birth:</td>
          <td style="padding: 7px 4px; border-bottom: 1px solid #475569; width: 34%;">${safeDob}</td>
          <td style="padding: 7px 4px; font-weight: bold; width: 12%;">Sex:</td>
          <td style="padding: 7px 4px; border-bottom: 1px solid #475569;">${safeSex}</td>
        </tr>
        <tr>
          <td style="padding: 7px 4px; font-weight: bold;">Nationality:</td>
          <td style="padding: 7px 4px; border-bottom: 1px solid #475569;">${safeNationality}</td>
          <td style="padding: 7px 4px; font-weight: bold;">Height:</td>
          <td style="padding: 7px 4px; border-bottom: 1px solid #475569;">${safeHeight}</td>
        </tr>
        <tr>
          <td style="padding: 7px 4px; font-weight: bold;">Playing Position:</td>
          <td style="padding: 7px 4px; border-bottom: 1px solid #475569;" colspan="3"><strong>${safePosition}</strong></td>
        </tr>
        <tr>
          <td style="padding: 7px 4px; font-weight: bold;">Special Features:</td>
          <td style="padding: 7px 4px; border-bottom: 1px solid #475569;" colspan="3">${safeSpecial}</td>
        </tr>
        <tr>
          <td style="padding: 7px 4px; font-weight: bold;">Home Address:</td>
          <td style="padding: 7px 4px; border-bottom: 1px solid #475569;" colspan="3">${safeAddress}</td>
        </tr>
        <tr>
          <td style="padding: 7px 4px; font-weight: bold;">Father’s Name:</td>
          <td style="padding: 7px 4px; border-bottom: 1px solid #475569;" colspan="3">${safeFather}</td>
        </tr>
        <tr>
          <td style="padding: 7px 4px; font-weight: bold;">Mother’s Name:</td>
          <td style="padding: 7px 4px; border-bottom: 1px solid #475569;" colspan="3">${safeMother}</td>
        </tr>
        <tr>
          <td style="padding: 7px 4px; font-weight: bold;">Guardian Phone:</td>
          <td style="padding: 7px 4px; border-bottom: 1px solid #475569;" colspan="3">${safePhone}</td>
        </tr>
      </table>

      <!-- Declaration -->
      <div style="margin-top: 20px; border-top: 1px solid #94a3b8; padding-top: 12px;">
        <h3 style="font-size: 12px; font-weight: 800; margin: 0 0 4px 0; text-transform: uppercase;">DECLARATION</h3>
        <p style="font-size: 11.5px; line-height: 1.45; margin: 0;">
          I/We solemnly and sincerely affirm that the information provided here is true and that I/we will adhere to the Academy's rules and regulations.
        </p>
        <p style="font-size: 11.5px; margin: 10px 0 12px 0;">Signed this <u>&nbsp; ${new Date().getDate()} &nbsp;</u> day of <u>&nbsp; ${new Date().toLocaleString('default', { month: 'long', year: 'numeric' })} &nbsp;</u></p>
        
        <div style="display: flex; justify-content: space-between; margin-top: 20px; font-size: 12px;">
          <div style="width: 45%;">
            <div style="border-bottom: 1px solid #111; height: 22px;"></div>
            <p style="margin: 4px 0 0 0; font-weight: bold;">Father’s / Guardian’s Signature</p>
          </div>
          <div style="width: 45%;">
            <div style="border-bottom: 1px solid #111; height: 22px; font-style: italic; padding-left: 5px;">${safeName}</div>
            <p style="margin: 4px 0 0 0; font-weight: bold;">Player’s Signature</p>
          </div>
        </div>
      </div>

      <!-- Official Use Section -->
      <div style="margin-top: 22px; border-top: 2px dashed #64748b; padding-top: 12px;">
        <div style="text-align: center; margin-bottom: 8px;">
          <span style="font-weight: 800; font-size: 12px; background: #e2e8f0; padding: 3px 12px; text-transform: uppercase;">OFFICIAL USE</span>
        </div>
        <p style="font-size: 12px; margin: 6px 0 2px 0; font-weight: bold;">Coach Comment:</p>
        <div style="border-bottom: 1px solid #94a3b8; height: 20px;"></div>
        <div style="border-bottom: 1px solid #94a3b8; height: 20px;"></div>

        <p style="font-size: 12px; margin: 12px 0 2px 0; font-weight: bold;">Chairman’s Comment:</p>
        <div style="border-bottom: 1px solid #94a3b8; height: 20px;"></div>
        <div style="border-bottom: 1px solid #94a3b8; height: 20px;"></div>
      </div>

      <div style="text-align: center; margin-top: 18px; font-size: 10px; color: #64748b; text-transform: uppercase; letter-spacing: 1px;">
        MEGARISE FOOTBALL ACADEMY • KADUNA, NIGERIA
      </div>
    </div>
  `;
}

// Show Registration Success Modal
function showRegistrationSuccessModal(data, syncResult = { status: 'not_configured' }) {
  const modal = document.getElementById('regSuccessModal');
  if (!modal) return;

  const refEl = document.getElementById('modalRegRef');
  const nameEl = document.getElementById('modalPlayerName');
  const statusEl = document.getElementById('modalSyncStatus');
  if (refEl) refEl.textContent = data.regId;
  if (nameEl) nameEl.textContent = data.fullName;

  if (statusEl) {
    statusEl.classList.remove('hidden', 'bg-emerald-500/10', 'text-emerald-300', 'border-emerald-500/40', 'bg-amber-500/10', 'text-amber-300', 'border-amber-500/40');
    if (syncResult.status === 'synced') {
      statusEl.classList.add('bg-emerald-500/10', 'text-emerald-300', 'border-emerald-500/40');
      statusEl.innerHTML = '<i class="fa-solid fa-circle-check mr-1.5"></i>Saved to Megarise records &amp; admin notified by email.';
    } else if (syncResult.status === 'error') {
      statusEl.classList.add('bg-amber-500/10', 'text-amber-300', 'border-amber-500/40');
      statusEl.innerHTML = '<i class="fa-solid fa-triangle-exclamation mr-1.5"></i>Online upload could not finish — please send your details via WhatsApp below or bring the printed slip.';
    } else {
      statusEl.classList.add('bg-amber-500/10', 'text-amber-300', 'border-amber-500/40');
      statusEl.innerHTML = '<i class="fa-solid fa-circle-info mr-1.5"></i>Saved on this device. Please also tap WhatsApp below or print your slip to complete submission.';
    }
  }

  // WhatsApp quick button for registration
  const waBtn = document.getElementById('modalWhatsAppBtn');
  if (waBtn) {
    waBtn.onclick = () => {
      const msg = `*NEW PLAYER REGISTRATION - MEGARISE FOOTBALL ACADEMY*
Reg ID: ${data.regId}
Name: ${data.fullName}
DOB: ${data.dob} (${data.sex})
Squad: ${data.recommendedSquad || ''}
Position: ${data.playingPosition}
Special Features: ${data.specialFeatures || 'None'}
Address: ${data.homeAddress}
Father: ${data.fatherName}
Mother: ${data.motherName}
Phone: ${data.guardianPhone || '+234...'}
Location: The Command Police Barracks, Kaduna`;
      openWhatsAppInquiry(msg);
    };
  }

  // Print button
  const printBtn = document.getElementById('modalPrintBtn');
  if (printBtn) {
    printBtn.onclick = () => {
      window.print();
    };
  }

  modal.classList.remove('hidden');
}

function closeRegModal() {
  const modal = document.getElementById('regSuccessModal');
  if (modal) modal.classList.add('hidden');
}

// Player Roster & Profile Interactive Filter
const dummyPlayers = [
  {
    id: 1,
    name: "Ibrahim 'Rashidi' Musa",
    squad: "U-17",
    category: "forward",
    position: "Centre Forward (Striker)",
    number: 9,
    height: "179 cm",
    foot: "Right (Strong Left)",
    dob: "14 May 2009",
    place: "Kaduna South, Kaduna",
    stats: { pace: 89, shooting: 91, dribbling: 84, passing: 76, physical: 82 },
    bio: "Prolific finisher with deadly instinct in the penalty box and explosive burst of pace. Top scorer in recent Kaduna grassroots invitational matches.",
    specialFeatures: "High sprint speed, accurate aerial heading, aggressive pressing",
    image: "assets/images/logo.png"
  },
  {
    id: 2,
    name: "Emmanuel Chidiebere",
    squad: "U-17",
    category: "midfielder",
    position: "Central Attacking Midfield",
    number: 10,
    height: "174 cm",
    foot: "Left Footed",
    dob: "22 Aug 2009",
    place: "Barnawa, Kaduna",
    stats: { pace: 82, shooting: 85, dribbling: 92, passing: 90, physical: 74 },
    bio: "Visionary playmaker with sublime vision and ball control. Dictates the tempo of the midfield with pinpoint through balls and set-piece specialty.",
    specialFeatures: "Left-footed playmaker, free-kick specialist, high tactical IQ",
    image: "assets/images/logo.png"
  },
  {
    id: 3,
    name: "Abubakar 'Wall' Sadiq",
    squad: "U-17",
    category: "goalkeeper",
    position: "Goalkeeper",
    number: 1,
    height: "184 cm",
    foot: "Right",
    dob: "05 Jan 2009",
    place: "Tudun Wada, Kaduna",
    stats: { pace: 70, shooting: 45, dribbling: 60, passing: 81, physical: 88, reflexes: 93 },
    bio: "Commanding shot-stopper with outstanding reach, rapid reflexes, and fearless aerial presence in 1v1 duels. Organizes the defensive line with great vocal authority.",
    specialFeatures: "Penalty stopper, athletic diving reflexes, excellent distribution",
    image: "assets/images/logo.png"
  },
  {
    id: 4,
    name: "Usman Danladi",
    squad: "U-15",
    category: "midfielder",
    position: "Defensive Midfielder (Anchor)",
    number: 6,
    height: "168 cm",
    foot: "Both (Ambidextrous)",
    dob: "11 Feb 2011",
    place: "Malali, Kaduna",
    stats: { pace: 80, shooting: 72, dribbling: 79, passing: 86, physical: 84 },
    bio: "Tireless engine in the center of the pitch. Breaks up opposition attacks cleanly with precise tackles and initiates quick transitions to wingers.",
    specialFeatures: "Box-to-box stamina, clean ball recovery, disciplined tactical discipline",
    image: "assets/images/logo.png"
  },
  {
    id: 5,
    name: "Victor Kelechi",
    squad: "U-15",
    category: "forward",
    position: "Left Winger",
    number: 11,
    height: "165 cm",
    foot: "Right",
    dob: "19 Nov 2011",
    place: "Sabon Tasha, Kaduna",
    stats: { pace: 93, shooting: 82, dribbling: 88, passing: 78, physical: 70 },
    bio: "Electric pace down the flanks. Excellent dribbling capability in tight spaces with cut-inside finishing ability that troubles opposing fullbacks.",
    specialFeatures: "Explosive acceleration, close dribbling, crossing precision",
    image: "assets/images/logo.png"
  },
  {
    id: 6,
    name: "Kabir 'Tank' Aliyu",
    squad: "U-15",
    category: "defender",
    position: "Centre Back (Captain)",
    number: 4,
    height: "176 cm",
    foot: "Right",
    dob: "08 Oct 2011",
    place: "Kawo, Kaduna",
    stats: { pace: 78, shooting: 58, dribbling: 66, passing: 82, physical: 88 },
    bio: "Rock-solid defensive leader. Exceptional timing in slide tackles and commanding in aerial challenges. Natural leadership on and off the pitch.",
    specialFeatures: "Aerial dominance, captain's leadership, defensive reading of the game",
    image: "assets/images/logo.png"
  },
  {
    id: 7,
    name: "Godwin Sunday",
    squad: "U-13",
    category: "defender",
    position: "Right Wing Back",
    number: 2,
    height: "156 cm",
    foot: "Right",
    dob: "15 Mar 2013",
    place: "Constitution Road, Kaduna",
    stats: { pace: 84, shooting: 62, dribbling: 76, passing: 78, physical: 72 },
    bio: "Energetic young wingback who covers the entire right corridor. Delivers accurate crosses while showing impressive recovery pace and work rate.",
    specialFeatures: "Speed endurance, crisp crossing, recovery tackling",
    image: "assets/images/logo.png"
  },
  {
    id: 8,
    name: "Aliyu Mohammed",
    squad: "U-13",
    category: "forward",
    position: "Right Winger / Inside Forward",
    number: 7,
    height: "158 cm",
    foot: "Left Footed",
    dob: "30 Jun 2013",
    place: "Rigasa, Kaduna",
    stats: { pace: 87, shooting: 79, dribbling: 85, passing: 75, physical: 69 },
    bio: "Exciting, skillful young winger with sharp footwork, close dribbling, and fearless attacking instincts in Kaduna youth friendlies.",
    specialFeatures: "Quick feet, confident 1v1 take-ons, smart off-the-ball runs",
    image: "assets/images/logo.png"
  }
];

function initPlayerRoster() {
  const container = document.getElementById('playersGrid');
  if (!container) return;

  let currentSquadFilter = 'all';
  let currentPosFilter = 'all';
  let currentSearch = '';

  const render = () => {
    const filtered = dummyPlayers.filter(p => {
      const matchSquad = currentSquadFilter === 'all' || p.squad.toLowerCase() === currentSquadFilter.toLowerCase();
      const matchPos = currentPosFilter === 'all' || p.category.toLowerCase() === currentPosFilter.toLowerCase();
      const matchSearch = currentSearch === '' || p.name.toLowerCase().includes(currentSearch.toLowerCase()) || p.position.toLowerCase().includes(currentSearch.toLowerCase());
      return matchSquad && matchPos && matchSearch;
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="col-span-full text-center py-12 bg-slate-900/40 rounded-2xl border border-slate-800 p-8">
          <i class="fa-solid fa-users-slash text-4xl text-amber-400/60 mb-3"></i>
          <h3 class="text-xl font-bold text-white mb-1">No Players Found</h3>
          <p class="text-slate-400 text-sm">Try clearing your filters or search term to see more players.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map(player => `
      <div class="group bg-slate-900/90 border border-slate-800 hover:border-amber-400/60 rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl hover:shadow-amber-500/10 flex flex-col">
        <!-- Player Header & Badge -->
        <div class="relative h-64 bg-slate-950 overflow-hidden">
          <img src="${player.image}" alt="${player.name}" class="${player.image === 'assets/images/logo.png' ? 'w-full h-full object-contain p-8 opacity-40 group-hover:opacity-60 group-hover:scale-105 transition-all duration-500' : 'w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 opacity-90 group-hover:opacity-100'}" onerror="this.onerror=null; this.src='assets/images/logo.png'; this.className='w-full h-full object-contain p-8 opacity-40';">
          <div class="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-black/40"></div>
          
          <div class="absolute top-3 left-3 bg-blue-950/90 border border-amber-400/40 text-amber-300 font-bold px-3 py-1 rounded-full text-xs shadow-md">
            ${player.squad} Squad
          </div>
          <div class="absolute top-3 right-3 w-10 h-10 rounded-full bg-amber-400 text-slate-950 font-black text-base flex items-center justify-center shadow-lg font-heading">
            #${player.number}
          </div>

          <div class="absolute bottom-3 left-3 right-3">
            <span class="text-xs font-semibold text-emerald-400 uppercase tracking-wider">${player.position}</span>
            <h3 class="text-xl font-black text-white leading-tight font-heading group-hover:text-amber-400 transition-colors">${player.name}</h3>
          </div>
        </div>

        <!-- Body Details -->
        <div class="p-5 flex-1 flex flex-col justify-between">
          <div class="space-y-2 mb-4 text-xs text-slate-300">
            <div class="flex justify-between border-b border-slate-800 pb-1.5">
              <span class="text-slate-400">Preferred Foot:</span>
              <span class="font-bold text-white">${player.foot}</span>
            </div>
            <div class="flex justify-between border-b border-slate-800 pb-1.5">
              <span class="text-slate-400">Height:</span>
              <span class="font-bold text-white">${player.height}</span>
            </div>
            <div class="flex justify-between border-b border-slate-800 pb-1.5">
              <span class="text-slate-400">Origin / Base:</span>
              <span class="font-bold text-white">${player.place}</span>
            </div>
          </div>

          <!-- Quick Stats Preview -->
          <div class="grid grid-cols-3 gap-2 py-2 px-3 bg-slate-950/60 rounded-xl border border-slate-800/80 mb-4 text-center">
            <div>
              <div class="text-[10px] text-slate-400 uppercase font-semibold">Pace</div>
              <div class="text-sm font-bold text-amber-400">${player.stats.pace}</div>
            </div>
            <div>
              <div class="text-[10px] text-slate-400 uppercase font-semibold">Pass</div>
              <div class="text-sm font-bold text-white">${player.stats.passing}</div>
            </div>
            <div>
              <div class="text-[10px] text-slate-400 uppercase font-semibold">Dribble</div>
              <div class="text-sm font-bold text-emerald-400">${player.stats.dribbling}</div>
            </div>
          </div>

          <button onclick="openPlayerModal(${player.id})" class="w-full bg-slate-800 hover:bg-amber-400 hover:text-slate-950 text-white font-bold py-2.5 px-4 rounded-xl text-xs uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2">
            <span>View Scouting Profile</span>
            <i class="fa-solid fa-arrow-right text-[10px]"></i>
          </button>
        </div>
      </div>
    `).join('');
  };

  // Setup Filter Buttons
  const squadBtns = document.querySelectorAll('.squad-filter-btn');
  squadBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      squadBtns.forEach(b => {
        b.classList.remove('bg-amber-400', 'text-slate-950');
        b.classList.add('bg-slate-900', 'text-slate-300');
      });
      btn.classList.add('bg-amber-400', 'text-slate-950');
      btn.classList.remove('bg-slate-900', 'text-slate-300');
      currentSquadFilter = btn.dataset.squad;
      render();
    });
  });

  const posSelect = document.getElementById('positionFilterSelect');
  if (posSelect) {
    posSelect.addEventListener('change', (e) => {
      currentPosFilter = e.target.value;
      render();
    });
  }

  const searchInput = document.getElementById('playerSearchInput');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      currentSearch = e.target.value.trim();
      render();
    });
  }

  render();
}

// Open Player Detail Modal
window.openPlayerModal = function(playerId) {
  const player = dummyPlayers.find(p => p.id === playerId);
  if (!player) return;

  const modal = document.getElementById('playerDetailModal');
  const content = document.getElementById('playerModalContent');
  if (!modal || !content) return;

  content.innerHTML = `
    <div class="relative bg-slate-900 border border-slate-700 rounded-3xl overflow-hidden max-w-2xl w-full mx-4 shadow-2xl text-left">
      <!-- Close Button -->
      <button onclick="closePlayerModal()" class="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-red-600 text-white flex items-center justify-center transition-colors">
        <i class="fa-solid fa-xmark text-lg"></i>
      </button>

      <div class="grid grid-cols-1 md:grid-cols-2">
        <!-- Photo Side -->
        <div class="relative h-64 md:h-auto min-h-[300px] bg-slate-950">
          <img src="${player.image}" alt="${player.name}" class="${player.image === 'assets/images/logo.png' ? 'w-full h-full object-contain p-10 opacity-45' : 'w-full h-full object-cover object-top'}" onerror="this.onerror=null; this.src='assets/images/logo.png'; this.className='w-full h-full object-contain p-10 opacity-45';">
          <div class="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent"></div>
          <div class="absolute bottom-4 left-4 right-4">
            <span class="inline-block bg-amber-400 text-slate-950 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider mb-1">
              #${player.number} • ${player.squad} Squad
            </span>
            <h2 class="text-2xl font-black text-white font-heading">${player.name}</h2>
            <p class="text-emerald-400 text-xs font-bold uppercase tracking-wider">${player.position}</p>
          </div>
        </div>

        <!-- Details Side -->
        <div class="p-6 flex flex-col justify-between">
          <div>
            <h3 class="text-xs font-bold uppercase tracking-wider text-amber-400 mb-3 border-b border-slate-800 pb-1">
              Scouting Bio & Physical Metrics
            </h3>
            <p class="text-xs text-slate-300 leading-relaxed mb-4">${player.bio}</p>

            <div class="grid grid-cols-2 gap-2 text-xs mb-4">
              <div class="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                <span class="text-slate-400 block text-[10px]">Date of Birth</span>
                <span class="font-bold text-white">${player.dob}</span>
              </div>
              <div class="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                <span class="text-slate-400 block text-[10px]">Preferred Foot</span>
                <span class="font-bold text-white">${player.foot}</span>
              </div>
              <div class="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                <span class="text-slate-400 block text-[10px]">Height</span>
                <span class="font-bold text-white">${player.height}</span>
              </div>
              <div class="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                <span class="text-slate-400 block text-[10px]">Hometown</span>
                <span class="font-bold text-white">${player.place}</span>
              </div>
            </div>

            <div class="bg-blue-950/40 border border-blue-800/40 p-3 rounded-xl mb-4 text-xs">
              <span class="font-bold text-amber-300 block mb-0.5">Special Skillset:</span>
              <span class="text-slate-300">${player.specialFeatures}</span>
            </div>
          </div>

          <div class="pt-2">
            <button onclick="openWhatsAppInquiry('Hello Megarise Academy, I am a scout/coach interested in inquiring about player #${player.number} ${player.name} (${player.squad} squad).')" class="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2.5 px-4 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all">
              <i class="fa-brands fa-whatsapp text-sm"></i>
              <span>Scout / Inquire via WhatsApp</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  modal.classList.remove('hidden');
};

window.closePlayerModal = function() {
  const modal = document.getElementById('playerDetailModal');
  if (modal) modal.classList.add('hidden');
};

// Contact Form Handler
function initContactForm() {
  const form = document.getElementById('contactMessageForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('contactName').value.trim();
    const email = document.getElementById('contactEmail').value.trim();
    const phone = document.getElementById('contactPhone').value.trim();
    const subject = document.getElementById('contactSubject').value;
    const message = document.getElementById('contactMessage').value.trim();

    const fullMessage = `*NEW CONTACT MESSAGE - MEGARISE FOOTBALL ACADEMY*
From: ${name}
Phone: ${phone}
Email: ${email || 'N/A'}
Subject: ${subject}
Message: ${message}`;

    openWhatsAppInquiry(fullMessage);
    form.reset();
    alert("Thank you! Your message has been prepared. You can also chat directly on WhatsApp with our academy director.");
  });
}
