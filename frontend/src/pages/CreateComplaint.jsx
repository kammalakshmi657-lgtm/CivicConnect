import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import {
    checkDuplicateComplaints,
    classifyComplaint,
    createComplaint
} from "../services/api";

const styles = `
.form-page, .form-page * { box-sizing: border-box; }

.form-page {
    min-height: calc(100vh - 70px);
    padding: 30px 20px;
    background:
        radial-gradient(circle at 85% 12%, rgba(218,229,211,.4), transparent 28%),
        #f5f4ed;
    color: #203c32;
    overflow-x: hidden;
}

.form-layout {
    width: 100%;
    max-width: 1100px;
    margin: 0 auto;
}

.form-intro {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 20px;
    margin: 0 0 24px;
}

.form-intro-text { max-width: 800px; }

.form-eyebrow {
    color: #64816e;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 2px;
}

.form-intro h1 {
    font-size: clamp(30px, 4vw, 42px);
    line-height: 1.12;
    margin: 9px 0;
    color: #183d30;
    letter-spacing: -1.5px;
}

.form-intro p {
    color: #718078;
    line-height: 1.65;
    margin: 0;
    font-size: 15px;
}

.form-intro-art {
    width: 90px;
    height: 90px;
    flex-shrink: 0;
    border-radius: 20px;
    background: #e4eadf;
    display: grid;
    place-items: center;
    font-size: 45px;
}

/* Main fix: two columns with a controlled, small gap */
.form-content-grid {
    display: grid;
    grid-template-columns: minmax(0,  minmax(0, 1fr)) minmax(270px, 320px);
    gap: 20px;
    align-items: start;
    width: 100%;
    max-width: 1100px;
    margin: 0 auto;
}

.form-card {
    width: 100%;
    min-width: 0;
    background: #fff;
    border: 1px solid #e8ebe3;
    border-radius: 20px;
    padding: 26px;
    box-shadow: 0 15px 40px rgba(32,60,50,.055);
}

.form-header { margin-bottom: 23px; }

.form-header h2 {
    margin: 0 0 7px;
    font-size: 24px;
    color: #214737;
}

.form-header p {
    color: #87928a;
    margin: 0;
    font-size: 13px;
}

.form-section-label {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 24px 0 14px;
    color: #254b3a;
    font-weight: 750;
    font-size: 15px;
}

.form-section-label span {
    width: 29px;
    height: 29px;
    border-radius: 9px;
    display: grid;
    place-items: center;
    background: #eaf0e8;
    color: #41694f;
    font-size: 13px;
}

.form-card form > label {
    display: block;
    margin: 15px 0 8px;
    color: #40574b;
    font-size: 13px;
    font-weight: 700;
}

.form-card input:not([type="file"]),
.form-card textarea,
.form-card select {
    width: 100%;
    border: 1px solid #e0e7df;
    border-radius: 10px;
    background: #fbfcf9;
    color: #263d31;
    padding: 12px 14px;
    font: inherit;
    font-size: 14px;
    outline: none;
    transition: .2s ease;
}

.form-card input:not([type="file"]) { height: 46px; }

.form-card textarea {
    min-height: 120px;
    resize: vertical;
    line-height: 1.6;
}

.form-card input:focus,
.form-card textarea:focus,
.form-card select:focus {
    border-color: #648b6e;
    background: #fff;
    box-shadow: 0 0 0 3px rgba(100,139,110,.12);
}

.form-card input::placeholder,
.form-card textarea::placeholder { color: #a5afa7; }

.gps-button,
.triage-button,
.submit-complaint-button,
.manual-review-button {
    border: 0;
    border-radius: 10px;
    padding: 12px 17px;
    font-size: 13px;
    font-weight: 750;
    cursor: pointer;
    transition: .2s;
}

.gps-button {
    margin-top: 11px;
    background: #edf3eb;
    color: #315b40;
}

.gps-button:hover { background: #dfeadd; }

.location-message,
.coordinates-note {
    font-size: 12px;
    color: #63806b;
    margin: 9px 0;
}

.form-upload {
    border: 1.5px dashed #b9c9b8;
    border-radius: 13px;
    background: #f8faf6;
    padding: 20px;
    text-align: center;
    margin-top: 8px;
}

.form-upload-icon { font-size: 27px; margin-bottom: 7px; }

.form-upload strong {
    display: block;
    font-size: 13px;
    color: #365b43;
}

.form-upload p {
    margin: 6px 0 12px;
    color: #89958b;
    font-size: 11px;
}

.form-upload input { max-width: 100%; font-size: 12px; }
.upload-hint { color: #89958b; font-size: 11px; }

.image-preview-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill,minmax(120px,1fr));
    gap: 12px;
    margin-top: 14px;
}

.image-preview {
    overflow: hidden;
    border: 1px solid #e5e9e1;
    border-radius: 11px;
    padding: 8px;
}

.image-preview img {
    width: 100%;
    height: 95px;
    object-fit: cover;
    border-radius: 8px;
}

.image-preview small {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: #829087;
    margin-top: 7px;
}

.remove-image-button {
    margin-top: 7px;
    border: 0;
    background: #f9e9e5;
    color: #a34b3d;
    border-radius: 7px;
    padding: 6px 9px;
    cursor: pointer;
    font-size: 11px;
}

.triage-button {
    width: 100%;
    margin-top: 17px;
    background: #e9f0e6;
    color: #315b40;
    border: 1px solid #dbe7d8;
}

.triage-button:hover { background: #dce9d8; }
.triage-button:disabled, button:disabled { opacity: .55; cursor: not-allowed; }

.triage-preview,
.manual-review-notice {
    display: grid;
    gap: 9px;
    padding: 17px;
    margin-top: 14px;
    border-radius: 12px;
    background: #f0f5ed;
    border: 1px solid #dce9d8;
    color: #46634c;
    font-size: 13px;
}

.triage-preview > strong { color: #28513a; font-size: 15px; }
.priority-text { font-weight: 800; }
.priority-critical { color: #b63c36; }
.priority-high { color: #c66b32; }
.priority-medium { color: #a17c27; }
.priority-low { color: #47835b; }

.submit-complaint-button {
    width: 100%;
    margin-top: 18px;
    background: #244b39;
    color: #fff;
    min-height: 49px;
    font-size: 14px;
}

.submit-complaint-button:hover {
    background: #356b4d;
    transform: translateY(-1px);
}

.manual-review-button {
    width: 100%;
    margin-top: 10px;
    background: #f4eee2;
    color: #806333;
}

.form-error,
.duplicate-check-notice {
    padding: 13px 15px;
    border-radius: 10px;
    background: #fff0ed;
    color: #a64c3f;
    font-size: 13px;
    margin-bottom: 14px;
}

.duplicate-check-notice {
    background: #f6f2e7;
    color: #806b3c;
    display: grid;
    gap: 5px;
}

.duplicate-warning {
    background: #fff9ed;
    border: 1px solid #efdfbd;
    border-radius: 13px;
    padding: 16px;
    margin-bottom: 19px;
}

.duplicate-warning-heading { display: flex; gap: 12px; }

.duplicate-warning-icon {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: #f1dfb9;
    color: #88642a;
    font-weight: 800;
}

.duplicate-warning h3 { margin: 0 0 5px; font-size: 15px; }

.duplicate-warning p,
.duplicate-warning-actions span {
    font-size: 12px;
    color: #85734f;
    line-height: 1.5;
}

.duplicate-match-list { display: grid; gap: 9px; margin-top: 13px; }

.duplicate-match-card {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    align-items: center;
    padding: 12px;
    background: white;
    border-radius: 10px;
}

.duplicate-match-card div { display: grid; gap: 4px; font-size: 12px; }
.duplicate-match-card span, .duplicate-match-card small { color: #8b897e; }

.duplicate-view-button,
.duplicate-warning-actions button {
    border: 0;
    border-radius: 8px;
    background: #e9e3d4;
    color: #69552e;
    padding: 9px 12px;
    cursor: pointer;
    font-size: 11px;
    font-weight: 700;
}

.duplicate-warning-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 15px;
}

.duplicate-modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 1000;
    background: rgba(15,35,26,.55);
    display: grid;
    place-items: center;
    padding: 20px;
}

.duplicate-modal {
    width: min(480px,100%);
    background: white;
    border-radius: 18px;
    padding: 25px;
}

.duplicate-modal-heading { display: flex; justify-content: space-between; gap: 12px; }
.duplicate-modal-heading h3 { margin: 7px 0 15px; }
.duplicate-modal-heading span { color: #829087; font-size: 11px; }

.duplicate-modal-heading button {
    border: 0;
    background: transparent;
    font-size: 25px;
    cursor: pointer;
}

.duplicate-modal dl { display: grid; gap: 12px; }
.duplicate-modal dl div { border-bottom: 1px solid #edf0e9; padding-bottom: 9px; }
.duplicate-modal dt { color: #829087; font-size: 11px; }
.duplicate-modal dd { margin: 4px 0 0; font-size: 13px; overflow-wrap: anywhere; }

.duplicate-modal > button {
    width: 100%;
    border: 0;
    padding: 12px;
    border-radius: 9px;
    background: #244b39;
    color: white;
    cursor: pointer;
}

/* Right guidance panel */
.form-side-panel {
    display: grid;
    gap: 14px;
    position: sticky;
    top: 85px;
    min-width: 0;
    width: 100%;
}

.side-info-card {
    width: 100%;
    min-width: 0;
    background: #fff;
    border: 1px solid #e8ebe3;
    border-radius: 18px;
    padding: 21px;
    box-shadow: 0 12px 30px rgba(32,60,50,.045);
}

.side-card-eyebrow {
    color: #77917b;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 1.5px;
}

.side-info-card h3 {
    color: #214737;
    font-size: 18px;
    margin: 9px 0;
}

.side-info-card > p {
    color: #829087;
    font-size: 12px;
    line-height: 1.6;
    margin: 0;
}

.side-steps { display: grid; gap: 15px; margin-top: 19px; }

.side-step { display: flex; align-items: flex-start; gap: 11px; }

.side-step-number {
    width: 34px;
    height: 34px;
    flex-shrink: 0;
    display: grid;
    place-items: center;
    border-radius: 10px;
    background: #edf3eb;
    color: #41694f;
    font-size: 12px;
    font-weight: 800;
}

.side-step strong {
    display: block;
    color: #40574b;
    font-size: 12px;
    margin: 2px 0 4px;
}

.side-step small {
    display: block;
    color: #89958b;
    font-size: 11px;
    line-height: 1.5;
}

.side-tip {
    background: #eaf0e6;
    border: 1px solid #dce8d7;
    border-radius: 16px;
    padding: 17px;
}

.side-tip-heading {
    display: flex;
    align-items: center;
    gap: 9px;
    color: #315b40;
    font-size: 13px;
    font-weight: 800;
    margin-bottom: 8px;
}

.side-tip p {
    color: #718078;
    font-size: 11px;
    line-height: 1.65;
    margin: 0;
}

.side-trust {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    padding: 4px 3px;
    color: #66806c;
    font-size: 11px;
    line-height: 1.5;
}

.side-trust span { font-size: 17px; }

@media(max-width:760px) {
    .form-content-grid { grid-template-columns: minmax(0, 1fr); gap: 16px; }
    .form-side-panel { position: static; grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media(max-width:560px) {
    .form-page { padding: 22px 12px; }
    .form-intro { margin-bottom: 19px; }
    .form-intro-art { display: none; }
    .form-intro h1 { font-size: 30px; }
    .form-intro p { font-size: 13px; }
    .form-card { padding: 20px 16px; }
    .form-side-panel { grid-template-columns: 1fr; }
    .duplicate-match-card { align-items: flex-start; flex-direction: column; }
}

/* CivicConnect premium complaint experience */
#root:has(.form-page) {
    width: 100%;
    max-width: none;
    border-inline: 0;
    text-align: left;
}

.form-page {
    min-height: calc(100vh - 70px);
    padding: 30px clamp(18px, 2.4vw, 36px) 50px;
    background:
        radial-gradient(ellipse at 92% 8%, rgba(216, 229, 214, .42), transparent 28%),
        #f6f7f2;
    color: #233a34;
    font-family: 'DM Sans', 'Segoe UI', sans-serif;
}

.form-layout {
    width: 100%;
    max-width: 1500px;
    margin: 0 auto;
}

.form-intro {
    align-items: center;
    justify-content: flex-start;
    gap: 20px;
    margin-bottom: 27px;
    padding: 0 2px;
}

.form-intro-text { max-width: 800px; }

.form-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    color: #527967;
    font-size: 10px;
    letter-spacing: 1.65px;
}

.form-eyebrow::before {
    content: '';
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #5a9676;
    box-shadow: 0 0 0 4px #e4eee6;
}

.form-intro h1 {
    margin: 10px 0 8px;
    color: #18372f;
    font-family: 'Manrope', 'Segoe UI', sans-serif;
    font-size: clamp(30px, 3.2vw, 43px);
    letter-spacing: -1.7px;
    line-height: 1.12;
    font-weight: 800;
}

.form-intro p {
    max-width: 660px;
    color: #6c7b74;
    font-size: 14px;
    line-height: 1.65;
}

.form-intro-art {
    width: auto;
    height: auto;
    padding: 11px 15px;
    border: 1px solid #dfe9e0;
    border-radius: 12px;
    background: rgba(255,255,255,.72);
    color: #536e60;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: .2px;
    box-shadow: 0 4px 14px rgba(30, 59, 47, .04);
}

.form-content-grid {
    display: grid;
    width: 100%;
    max-width: 1500px;
    margin: 0 auto;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
    gap: 28px;
    align-items: start;
}

.form-card {
    width: 100%;
    max-width: none;
    min-width: 0;
    margin: 0;
    padding: clamp(22px, 2.5vw, 36px);
    border: 1px solid #e3e9e1;
    border-radius: 18px;
    box-shadow: 0 16px 42px rgba(24, 55, 47, .065);
}

.form-header {
    padding-bottom: 19px;
    margin-bottom: 20px;
    border-bottom: 1px solid #edf0eb;
}

.form-header h2 {
    margin: 0 0 6px;
    color: #1f3b33;
    font-family: 'Manrope', 'Segoe UI', sans-serif;
    font-size: 22px;
    font-weight: 800;
    text-align: left;
    letter-spacing: -.5px;
}

.form-header p { color: #7a8981; font-size: 13px; }

.form-section-label {
    gap: 11px;
    margin: 25px 0 12px;
    color: #263f36;
    font-size: 14px;
    letter-spacing: -.1px;
}

.form-section-label:first-child { margin-top: 0; }

.form-section-label span {
    width: 30px;
    height: 30px;
    border: 1px solid #dce8df;
    border-radius: 9px;
    background: #eff5ef;
    color: #42705a;
    font-size: 11px;
}

.form-card form > label {
    margin: 14px 0 7px;
    color: #465a51;
    font-size: 12px;
    font-weight: 700;
}

.form-card input:not([type="file"]),
.form-card textarea,
.form-card select {
    border-color: #dce5dd;
    border-radius: 9px;
    background: #fdfefc;
    color: #263e34;
    padding: 11px 13px;
    font-size: 13px;
    transition: border-color .2s ease, box-shadow .2s ease, background .2s ease;
}

.form-card input:not([type="file"]) { height: 44px; }
.form-card textarea { min-height: 112px; }

.form-card input:focus,
.form-card textarea:focus,
.form-card select:focus {
    border-color: #659079;
    box-shadow: 0 0 0 3px rgba(84, 132, 105, .13);
}

.form-card input::placeholder,
.form-card textarea::placeholder { color: #9aa79f; }

.gps-button,
.triage-button,
.submit-complaint-button,
.manual-review-button {
    border-radius: 9px;
    font-family: inherit;
    transition: background .2s ease, border-color .2s ease, transform .2s ease, box-shadow .2s ease;
}

.gps-button {
    margin-top: 9px;
    padding: 10px 13px;
    border: 1px solid #dce8df;
    background: #f0f5f0;
    color: #315d47;
    font-size: 12px;
}
.gps-button:hover { background: #e4eee5; border-color: #c9ddce; }

.location-message,
.coordinates-note { color: #557765; font-size: 11px; }

.form-upload {
    padding: 19px;
    border: 1px dashed #aec5b3;
    border-radius: 12px;
    background: #f8faf7;
    transition: background .2s ease, border-color .2s ease;
}
.form-upload:hover { background: #f2f7f2; border-color: #789d82; }
.form-upload-icon { margin-bottom: 7px; font-size: 23px; }
.form-upload strong { color: #355a45; font-size: 12px; }
.form-upload p { color: #839188; font-size: 11px; line-height: 1.5; }
.form-upload input { color: #596e61; }
.upload-hint { margin-top: 8px; color: #849188; font-size: 10px; }

.image-preview-grid { grid-template-columns: repeat(auto-fill, minmax(115px, 1fr)); gap: 10px; }
.image-preview { border-color: #e2e9e2; background: #fff; }
.image-preview img { height: 88px; }
.image-preview small { font-size: 10px; }

.triage-button {
    margin-top: 13px;
    border: 1px solid #d7e5d9;
    background: #edf4ee;
    color: #315d46;
    font-size: 12px;
}
.triage-button:hover:not(:disabled) { background: #e1eee3; border-color: #c6dbc9; }
.triage-button:disabled, button:disabled { opacity: .58; }

.triage-preview,
.manual-review-notice {
    border-color: #d7e6d9;
    border-radius: 11px;
    background: #f1f6f0;
    color: #536c5a;
    font-size: 12px;
    line-height: 1.55;
}
.triage-preview > strong { color: #28523b; }

.submit-complaint-button {
    min-height: 48px;
    background: #214b3a;
    box-shadow: 0 7px 15px rgba(30, 77, 57, .13);
    font-size: 13px;
}
.submit-complaint-button:hover:not(:disabled) {
    background: #2d6549;
    box-shadow: 0 9px 20px rgba(30, 77, 57, .2);
    transform: translateY(-1px);
}
.manual-review-button { font-size: 12px; }

.form-error,
.duplicate-check-notice { border-radius: 9px; font-size: 12px; line-height: 1.5; }
.duplicate-warning { border-radius: 12px; }
.duplicate-match-card { border: 1px solid #f0eadc; }

.form-side-panel {
    position: sticky;
    top: 88px;
    width: 100%;
    min-width: 0;
    grid-template-columns: minmax(0, 1fr);
    gap: 13px;
}

.form-side-panel > * { min-width: 0; }

.side-info-card {
    padding: 20px;
    border-color: #e3e9e2;
    border-radius: 15px;
    box-shadow: 0 10px 28px rgba(24, 55, 47, .045);
}
.side-card-eyebrow { color: #658675; font-size: 9px; letter-spacing: 1.35px; }
.side-info-card h3 { margin: 7px 0; color: #203d33; font-size: 17px; letter-spacing: -.25px; }
.side-info-card > p { color: #75847c; font-size: 11px; line-height: 1.55; }
.side-steps { gap: 13px; margin-top: 16px; }
.side-step { gap: 10px; }
.side-step-number { width: 30px; height: 30px; border-radius: 9px; background: #edf4ee; color: #47745b; font-size: 10px; }
.side-step strong { color: #3a5548; font-size: 11px; margin: 1px 0 3px; }
.side-step small { color: #7f8e85; font-size: 10px; line-height: 1.45; }

.side-visual-card {
    overflow: hidden;
    position: relative;
    min-height: 174px;
    padding: 18px;
    border: 1px solid #294d48;
    border-radius: 15px;
    background: linear-gradient(125deg, #173b36, #234c53 60%, #334d57);
    color: #fff;
    box-shadow: 0 12px 25px rgba(24, 55, 47, .13);
}
.side-visual-copy { position: relative; z-index: 1; max-width: 66%; }
.side-visual-copy span { color: #b7d1c3; font-size: 9px; font-weight: 800; letter-spacing: 1.25px; }
.side-visual-copy h3 { margin: 8px 0 5px; font-size: 16px; line-height: 1.25; letter-spacing: -.3px; }
.side-visual-copy p { color: #d0ded8; font-size: 10px; line-height: 1.5; }
.civic-illustration { position: absolute; right: 0; bottom: 0; width: 55%; height: 100%; opacity: .95; }

.assistant-card {
    padding: 18px 20px;
    border: 1px solid #e0e9e2;
    border-radius: 15px;
    background: #fff;
    box-shadow: 0 9px 24px rgba(24, 55, 47, .04);
}
.assistant-heading { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.assistant-icon { display: grid; place-items: center; width: 31px; height: 31px; border-radius: 9px; background: #eaf3ed; color: #39684f; font-size: 15px; }
.assistant-heading span:last-child { color: #29463a; font-size: 12px; font-weight: 800; }
.assistant-card > p { color: #77877e; font-size: 10px; line-height: 1.55; }
.assistant-example { margin-top: 12px; padding: 11px 12px; border-radius: 10px; background: #f6f8f5; }
.assistant-example-label { display: block; margin-bottom: 7px; color: #829087; font-size: 8px; font-weight: 800; letter-spacing: 1px; }
.assistant-example blockquote { margin: 0 0 9px; color: #4a5e53; font-size: 10px; line-height: 1.45; }
.assistant-tags { display: flex; flex-wrap: wrap; gap: 5px; }
.assistant-tags span { padding: 4px 7px; border: 1px solid #e1e9e1; border-radius: 20px; background: white; color: #55715e; font-size: 8px; font-weight: 700; }
.assistant-example-note { display: block; margin-top: 7px; color: #97a198; font-size: 8px; }

.side-tip {
    padding: 17px 18px;
    border: 1px solid #dae7dc;
    border-radius: 14px;
    background: #edf4ed;
}
.side-tip-heading { gap: 8px; margin-bottom: 9px; color: #315c45; font-size: 12px; }
.side-tip p { color: #687b6e; font-size: 10px; line-height: 1.55; }
.reporting-tips { display: grid; gap: 8px; margin: 11px 0 0; padding: 0; list-style: none; }
.reporting-tips li { display: flex; gap: 7px; color: #65796c; font-size: 9px; line-height: 1.45; }
.reporting-tips li::before { content: '✓'; color: #4e8060; font-weight: 800; }

.service-note {
    display: flex;
    gap: 11px;
    align-items: flex-start;
    padding: 14px 15px;
    border: 1px solid #e6e9e4;
    border-radius: 12px;
    background: #fff;
}
.service-note-icon { flex: 0 0 auto; color: #566f62; font-size: 15px; }
.service-note strong { display: block; margin-bottom: 4px; color: #415a4c; font-size: 10px; }
.service-note p { color: #7c8981; font-size: 9px; line-height: 1.5; }

.side-trust { padding: 2px 3px; color: #728078; font-size: 10px; }
.side-trust span { font-size: 14px; }

@media(max-width: 1050px) {
    .form-content-grid { grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); }
}

@media(max-width: 820px) {
    .form-content-grid { grid-template-columns: minmax(0, 1fr); }
    .form-side-panel { position: static; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .side-visual-card { grid-column: 1 / -1; }
    .side-info-card { grid-row: span 2; }
}

@media(max-width: 560px) {
    .form-page { padding: 22px 13px 36px; }
    .form-intro { margin-bottom: 20px; }
    .form-intro-art { display: none; }
    .form-intro h1 { font-size: 30px; letter-spacing: -1px; }
    .form-intro p { font-size: 12px; }
    .form-card { padding: 20px 16px; border-radius: 14px; }
    .form-header h2 { font-size: 20px; }
    .form-side-panel { grid-template-columns: minmax(0, 1fr); }
    .side-info-card { grid-row: auto; }
    .side-visual-card { grid-column: auto; }
    .duplicate-match-card { align-items: flex-start; flex-direction: column; }
}
`;

function CreateComplaint() {
    const [formData, setFormData] = useState(() => {
        let description = "";
        try {
            const savedDraft = sessionStorage.getItem("civicconnect_voice_draft");
            if (savedDraft) {
                const parsedDraft = JSON.parse(savedDraft);
                description = parsedDraft.description || "";
                sessionStorage.removeItem("civicconnect_voice_draft");
            }
        } catch {
            // Continue with an empty description if the saved draft cannot be read.
        }

        return {
            title: "",
            description,
            location: ""
        };
    });

    const [message, setMessage] = useState("");
    const [locationMessage, setLocationMessage] = useState("");
    const [coordinates, setCoordinates] = useState(null);
    const [triage, setTriage] = useState(null);
    const [triageError, setTriageError] = useState("");
    const [images, setImages] = useState([]);
    const [analyzing, setAnalyzing] = useState(false);
    const [loading, setLoading] = useState(false);
    const [duplicateMatches, setDuplicateMatches] = useState([]);
    const [duplicateNotice, setDuplicateNotice] = useState("");
    const [duplicateCheckToken, setDuplicateCheckToken] = useState("");
    const [viewingDuplicate, setViewingDuplicate] = useState(null);

    const previewUrls = useRef(new Set());
    const navigate = useNavigate();

    useEffect(() => () => {
        previewUrls.current.forEach(preview => URL.revokeObjectURL(preview));
    }, []);

    const handleChange = (e) => {
        setTriage(null);
        setTriageError("");
        setDuplicateMatches([]);
        setDuplicateNotice("");
        setDuplicateCheckToken("");

        setFormData(current => ({
            ...current,
            [e.target.name]: e.target.value
        }));
    };

    const handleAnalyze = async () => {
        try {
            setAnalyzing(true);
            setMessage("");
            setTriageError("");

            const result = await classifyComplaint(formData);
            setTriage(result);
        } catch (error) {
            setTriage(null);
            setTriageError(
                error.message ||
                "Gemini classification is unavailable. You can submit for manual review."
            );
        } finally {
            setAnalyzing(false);
        }
    };

    const captureLocation = () => {
        if (!navigator.geolocation) {
            setLocationMessage("GPS is not supported by this browser.");
            return;
        }

        setLocationMessage("Requesting location permission...");

        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                setCoordinates({
                    latitude: coords.latitude,
                    longitude: coords.longitude
                });

                setDuplicateMatches([]);
                setDuplicateNotice("");
                setDuplicateCheckToken("");
                setLocationMessage("GPS coordinates added to this complaint.");
            },
            () => setLocationMessage("Location permission was denied or unavailable."),
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const handleImageSelection = (event) => {
        const selected = Array.from(event.target.files || []);
        event.target.value = "";

        const combined = [...images, ...selected];

        if (combined.length > 3) {
            setMessage("Choose no more than 3 images per complaint.");
            return;
        }

        const invalid = selected.find(file =>
            !["image/jpeg", "image/png"].includes(file.type) ||
            file.size > 5 * 1024 * 1024
        );

        if (invalid) {
            setMessage("Images must be JPG, JPEG, or PNG and no larger than 5 MB each.");
            return;
        }

        setMessage("");

        const newImages = selected.map(file => {
            const preview = URL.createObjectURL(file);
            previewUrls.current.add(preview);
            return { file, preview };
        });

        setImages(current => [...current, ...newImages]);
    };

    const removeImage = (indexToRemove) => {
        const removed = images[indexToRemove];

        if (removed) {
            URL.revokeObjectURL(removed.preview);
            previewUrls.current.delete(removed.preview);
        }

        setImages(current =>
            current.filter((_, index) => index !== indexToRemove)
        );
    };

    const handleSubmit = async (
        e,
        manualReviewRequested = false,
        continueAfterDuplicateCheck = false
    ) => {
        e?.preventDefault();

        let screeningTokenForSubmit = duplicateCheckToken;

        if (!manualReviewRequested && !triage) {
            setMessage("Analyze the complaint with Gemini first, or choose manual review if AI is unavailable.");
            return;
        }

        try {
            setMessage("");
            setDuplicateNotice("");
            setLoading(true);

            if (!continueAfterDuplicateCheck) {
                try {
                    const duplicateResult = await checkDuplicateComplaints({
                        ...formData,
                        coordinates,
                        classificationToken: triage?.classificationToken
                    });

                    screeningTokenForSubmit = duplicateResult.screeningToken || "";
                    setDuplicateCheckToken(duplicateResult.screeningToken || "");

                    if (duplicateResult.available && duplicateResult.matches?.length) {
                        setDuplicateMatches(duplicateResult.matches);
                        return;
                    }

                    setDuplicateMatches([]);

                    if (!duplicateResult.available) {
                        setDuplicateNotice(
                            duplicateResult.message ||
                            "Automatic duplicate comparison is temporarily unavailable. You can still submit your complaint."
                        );
                    }
                } catch (duplicateError) {
                    setDuplicateMatches([]);
                    screeningTokenForSubmit = "";
                    setDuplicateCheckToken("");

                    setDuplicateNotice(
                        duplicateError.message ||
                        "Duplicate comparison was unavailable. You can still submit your complaint."
                    );
                }
            }

            await createComplaint({
                ...formData,
                coordinates,
                classificationToken: triage?.classificationToken,
                duplicateCheckToken: screeningTokenForSubmit,
                allowSeparateComplaint: continueAfterDuplicateCheck,
                images: images.map(({ file }) => file),
                manualReviewRequested
            });

            alert("Complaint submitted successfully!");
            navigate("/my-complaints");
        } catch (error) {
            if (error.code === "POTENTIAL_DUPLICATES" && error.matches?.length) {
                setDuplicateMatches(error.matches);
                setDuplicateCheckToken(error.screeningToken || "");
                setMessage("");
                return;
            }

            setMessage(error.message || "Unable to submit complaint");

            if (error.manualReviewAvailable) {
                setTriage(null);
                setTriageError(error.message);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <style>{styles}</style>
            <Navbar />

            <main className="form-page">
                <div className="form-layout">
                    <section className="form-intro">
                        <div className="form-intro-text">
                            <span className="form-eyebrow">
                                CIVICCONNECT · CITIZEN SERVICES
                            </span>
                            <h1>Let's make our city better.</h1>
                            <p>
                                Report a civic issue in your area. Your report helps
                                the right department understand and address the problem.
                            </p>
                        </div>

                        <div className="form-intro-art" aria-hidden="true">🏙️</div>
                    </section>

                    <div className="form-content-grid">
                        <section className="form-card">
                            <div className="form-header">
                                <span className="side-card-eyebrow">CITIZEN ISSUE REPORT</span>
                                <h2>Create a complaint</h2>
                                <p>Tell us what happened and where. The right civic team can take it from there.</p>
                            </div>

                            {message && (
                                <div className="form-error" role="alert">{message}</div>
                            )}

                            {duplicateNotice && (
                                <div className="duplicate-check-notice" role="status">
                                    <strong>Duplicate check unavailable</strong>
                                    <span>{duplicateNotice}</span>
                                </div>
                            )}

                            {duplicateMatches.length > 0 && (
                                <section className="duplicate-warning" role="alert">
                                    <div className="duplicate-warning-heading">
                                        <span className="duplicate-warning-icon">!</span>
                                        <div>
                                            <h3>Possible duplicate reports</h3>
                                            <p>
                                                These reports may describe the same issue.
                                                Review them before continuing; your complaint
                                                will not be automatically rejected.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="duplicate-match-list">
                                        {duplicateMatches.map(match => (
                                            <article className="duplicate-match-card" key={match._id}>
                                                <div>
                                                    <strong>{match.title}</strong>
                                                    <span>Complaint ID: {match._id}</span>
                                                    <span>Status: {match.status}</span>
                                                    <span>Location: {match.location}</span>
                                                    {match.reason && <small>{match.reason}</small>}
                                                </div>

                                                <button
                                                    type="button"
                                                    className="duplicate-view-button"
                                                    onClick={() => setViewingDuplicate(match)}
                                                >
                                                    View existing complaint
                                                </button>
                                            </article>
                                        ))}
                                    </div>

                                    <div className="duplicate-warning-actions">
                                        <span>
                                            You can still report a separate issue at this location.
                                        </span>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (window.confirm("Submit this as a separate complaint?")) {
                                                    handleSubmit(null, !triage, true);
                                                }
                                            }}
                                            disabled={loading}
                                        >
                                            Continue submitting separately
                                        </button>
                                    </div>
                                </section>
                            )}

                            {viewingDuplicate && (
                                <div
                                    className="duplicate-modal-backdrop"
                                    role="presentation"
                                    onClick={() => setViewingDuplicate(null)}
                                >
                                    <section
                                        className="duplicate-modal"
                                        role="dialog"
                                        aria-modal="true"
                                        aria-labelledby="duplicate-modal-title"
                                        onClick={event => event.stopPropagation()}
                                    >
                                        <div className="duplicate-modal-heading">
                                            <div>
                                                <span>Existing report summary</span>
                                                <h3 id="duplicate-modal-title">
                                                    {viewingDuplicate.title}
                                                </h3>
                                            </div>

                                            <button
                                                type="button"
                                                aria-label="Close complaint summary"
                                                onClick={() => setViewingDuplicate(null)}
                                            >
                                                ×
                                            </button>
                                        </div>

                                        <dl>
                                            <div>
                                                <dt>Complaint ID</dt>
                                                <dd>{viewingDuplicate._id}</dd>
                                            </div>
                                            <div>
                                                <dt>Current status</dt>
                                                <dd>{viewingDuplicate.status}</dd>
                                            </div>
                                            <div>
                                                <dt>Location</dt>
                                                <dd>{viewingDuplicate.location}</dd>
                                            </div>
                                            <div>
                                                <dt>Submitted</dt>
                                                <dd>
                                                    {viewingDuplicate.createdAt
                                                        ? new Date(viewingDuplicate.createdAt).toLocaleString()
                                                        : "Unavailable"}
                                                </dd>
                                            </div>
                                        </dl>

                                        <button
                                            type="button"
                                            onClick={() => setViewingDuplicate(null)}
                                        >
                                            Close summary
                                        </button>
                                    </section>
                                </div>
                            )}

                            <form onSubmit={handleSubmit}>
                                <div className="form-section-label">
                                    <span>01</span> Describe the issue
                                </div>

                                <label htmlFor="complaint-title">Complaint title</label>
                                <input
                                    id="complaint-title"
                                    type="text"
                                    name="title"
                                    maxLength={160}
                                    placeholder="Example: Broken street light near the bus stop"
                                    value={formData.title}
                                    onChange={handleChange}
                                    required
                                />

                                <label htmlFor="complaint-description">Description</label>
                                <textarea
                                    id="complaint-description"
                                    name="description"
                                    maxLength={5000}
                                    placeholder="Describe what happened, how serious it is, and any details that may help..."
                                    value={formData.description}
                                    onChange={handleChange}
                                    required
                                />

                                <div className="form-section-label">
                                    <span>02</span> Where is the issue?
                                </div>

                                <label htmlFor="complaint-location">Location / Address</label>
                                <input
                                    id="complaint-location"
                                    type="text"
                                    name="location"
                                    maxLength={300}
                                    placeholder="Example: Main Road, Kurnool"
                                    value={formData.location}
                                    onChange={handleChange}
                                    required
                                />

                                <button
                                    type="button"
                                    className="gps-button"
                                    onClick={captureLocation}
                                >
                                    ⌖ &nbsp; Use my current GPS location
                                </button>

                                {locationMessage && (
                                    <p className="location-message" role="status">
                                        {locationMessage}
                                    </p>
                                )}

                                {coordinates && (
                                    <p className="coordinates-note">
                                        ✓ Coordinates captured: {coordinates.latitude.toFixed(5)}, {coordinates.longitude.toFixed(5)}
                                    </p>
                                )}

                                <div className="form-section-label">
                                    <span>03</span> Add supporting evidence
                                </div>

                                <div className="form-upload">
                                    <div className="form-upload-icon">📷</div>
                                    <strong>Add photos of the civic issue</strong>
                                    <p>
                                        Clear images help the reviewing team understand the problem.
                                    </p>

                                    <input
                                        id="complaint-images"
                                        type="file"
                                        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                                        multiple
                                        onChange={handleImageSelection}
                                        disabled={images.length >= 3 || loading}
                                    />
                                </div>

                                <p className="upload-hint">
                                    JPG, JPEG or PNG · Maximum 5 MB each · Up to 3 images.
                                </p>

                                {images.length > 0 && (
                                    <div className="image-preview-grid">
                                        {images.map(({ file, preview }, index) => (
                                            <div
                                                className="image-preview"
                                                key={`${file.name}-${file.lastModified}-${index}`}
                                            >
                                                <img
                                                    src={preview}
                                                    alt={`Complaint evidence preview ${index + 1}`}
                                                />
                                                <button
                                                    type="button"
                                                    className="remove-image-button"
                                                    onClick={() => removeImage(index)}
                                                    aria-label={`Remove ${file.name}`}
                                                >
                                                    Remove image
                                                </button>
                                                <small>{file.name}</small>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="form-section-label">
                                    <span>04</span> AI assessment
                                </div>

                                <p style={{
                                    color: "#829087",
                                    fontSize: "12px",
                                    lineHeight: 1.6
                                }}>
                                    Let CivicConnect analyze your report and suggest a category,
                                    responsible department and priority.
                                </p>

                                <button
                                    type="button"
                                    className="triage-button"
                                    onClick={handleAnalyze}
                                    disabled={
                                        analyzing ||
                                        !formData.title.trim() ||
                                        !formData.description.trim()
                                    }
                                >
                                    {analyzing ? "Analyzing with Gemini..." : "✦  Analyze complaint"}
                                </button>

                                {triageError && (
                                    <div className="manual-review-notice" role="alert">
                                        <strong>AI classification unavailable</strong>
                                        <span>{triageError}</span>
                                    </div>
                                )}

                                {triage && (
                                    <div
                                        className={`triage-preview ${triage.manualReviewRequired ? "manual-review-notice" : ""}`}
                                        role="status"
                                    >
                                        <strong>
                                            {triage.manualReviewRequired
                                                ? "AI prediction — manual review required"
                                                : "Gemini AI prediction"}
                                        </strong>

                                        <span>Category: {triage.predictedCategory}</span>
                                        <span>Department: {triage.suggestedDepartment}</span>
                                        <span>
                                            Priority:{" "}
                                            <b className={`priority-text priority-${triage.priority.toLowerCase()}`}>
                                                {triage.priority}
                                            </b>
                                        </span>
                                        <span>{triage.explanation}</span>
                                        <small>
                                            Gemini confidence: {Math.round(triage.confidence * 100)}%
                                        </small>

                                        {triage.manualReviewRequired && (
                                            <small>
                                                This prediction will not be automatically routed until reviewed.
                                            </small>
                                        )}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    className="submit-complaint-button"
                                    disabled={loading || !triage || duplicateMatches.length > 0}
                                >
                                    {duplicateMatches.length > 0
                                        ? "Review possible duplicates above"
                                        : loading
                                            ? "Submitting..."
                                            : "Submit complaint  →"}
                                </button>

                                {triageError && (
                                    <button
                                        type="button"
                                        className="manual-review-button"
                                        onClick={() => handleSubmit(null, true)}
                                        disabled={loading}
                                    >
                                        {loading ? "Submitting..." : "Submit for manual review"}
                                    </button>
                                )}
                            </form>
                        </section>

                        <aside className="form-side-panel" aria-label="Complaint reporting assistance">
                            <section className="side-visual-card">
                                <div className="side-visual-copy">
                                    <span>BETTER STREETS BEGIN HERE</span>
                                    <h3>Small reports.<br />Meaningful change.</h3>
                                    <p>Help local teams see what needs attention in your community.</p>
                                </div>
                                <svg className="civic-illustration" viewBox="0 0 220 170" role="img" aria-label="Illustration of a municipal road maintenance scene">
                                    <path d="M0 128h220v42H0z" fill="#183431" />
                                    <path d="M0 126h220v5H0z" fill="#6c8c79" opacity=".8" />
                                    <path d="M93 130h27v4H93zm53 0h27v4h-27z" fill="#d5d9bd" opacity=".8" />
                                    <path d="M130 53h49v73h-49z" fill="#d8e1d3" />
                                    <path d="M137 61h12v17h-12zm22 0h12v17h-12zm-22 25h12v17h-12zm22 0h12v17h-12z" fill="#668778" />
                                    <path d="M126 53h57v5h-57z" fill="#b9cbb9" />
                                    <path d="M24 99h6V58h-6z" fill="#aec7b3" />
                                    <circle cx="27" cy="52" r="17" fill="#80a98b" />
                                    <circle cx="17" cy="59" r="10" fill="#729b80" />
                                    <path d="M25 105h31l6 8H20z" fill="#e6b45e" />
                                    <path d="M30 89h22v15H30z" fill="#e9f0e2" />
                                    <path d="M33 92h9v8h-9zm12 0h5v8h-5z" fill="#4f7770" />
                                    <circle cx="31" cy="113" r="4" fill="#203c38" />
                                    <circle cx="51" cy="113" r="4" fill="#203c38" />
                                    <path d="M77 103l8-21 8 21h-5l-3-8-3 8z" fill="#e4b458" />
                                    <path d="M82 89h7" stroke="#fff0c8" strokeWidth="2" />
                                    <path d="M195 101h3V47h-3z" fill="#8fae9a" />
                                    <path d="M189 49h15l-4-9h-7z" fill="#d6e0d4" />
                                    <circle cx="196" cy="46" r="7" fill="#f1d38a" opacity=".9" />
                                    <path d="M98 107h21" stroke="#c9d4c7" strokeWidth="2" strokeDasharray="4 5" />
                                </svg>
                            </section>

                            <section className="side-info-card">
                                <span className="side-card-eyebrow">HOW IT WORKS</span>
                                <h3>Your report, step by step</h3>
                                <p>
                                    A few simple details help the concerned team
                                    understand and respond to the issue.
                                </p>

                                <div className="side-steps">
                                    <div className="side-step">
                                        <span className="side-step-number">01</span>
                                        <div>
                                            <strong>Describe the problem</strong>
                                            <small>Give your complaint a clear title and explanation.</small>
                                        </div>
                                    </div>

                                    <div className="side-step">
                                        <span className="side-step-number">02</span>
                                        <div>
                                            <strong>Add the location</strong>
                                            <small>Tell us where the civic issue is happening.</small>
                                        </div>
                                    </div>

                                    <div className="side-step">
                                        <span className="side-step-number">03</span>
                                        <div>
                                            <strong>Attach evidence</strong>
                                            <small>Photos can help explain the issue more clearly.</small>
                                        </div>
                                    </div>

                                    <div className="side-step">
                                        <span className="side-step-number">04</span>
                                        <div>
                                            <strong>AI routes it for review</strong>
                                            <small>Your report reaches the appropriate civic department.</small>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <section className="assistant-card">
                                <div className="assistant-heading">
                                    <span className="assistant-icon" aria-hidden="true">✦</span>
                                    <span>AI complaint assistant</span>
                                </div>
                                <p>Gemini reviews the details you provide to suggest an issue category, responsible department and urgency. A suggestion helps with routing; it does not replace a team’s review.</p>
                                <div className="assistant-example">
                                    <span className="assistant-example-label">ILLUSTRATIVE EXAMPLE</span>
                                    <blockquote>“A deep pothole on the road near the market entrance is causing vehicles to swerve.”</blockquote>
                                    <div className="assistant-tags">
                                        <span>Roads &amp; Infrastructure</span>
                                        <span>High priority</span>
                                    </div>
                                    <small className="assistant-example-note">Example only · your result depends on the report details</small>
                                </div>
                            </section>

                            <section className="side-tip">
                                <div className="side-tip-heading">
                                    <span aria-hidden="true">✦</span> Helpful reporting tips
                                </div>
                                <p>
                                    A few details make a report easier to understand and act on.
                                </p>
                                <ul className="reporting-tips">
                                    <li>Use a nearby landmark and the exact street or area.</li>
                                    <li>Say when you noticed it and how it affects people.</li>
                                    <li>Upload a clear photo taken from a safe, useful angle.</li>
                                    <li>Accurate GPS helps teams find the issue faster.</li>
                                </ul>
                            </section>

                            <section className="service-note">
                                <span className="service-note-icon" aria-hidden="true">ⓘ</span>
                                <div>
                                    <strong>About complaint information</strong>
                                    <p>This page does not display live service statistics. After submission, you can follow your report’s status in My Complaints.</p>
                                </div>
                            </section>

                            <div className="side-trust">
                                <span>🔒</span>
                                <div>
                                    <strong>Your report matters.</strong>
                                    <br />
                                    Please provide accurate details so the
                                    concerned team can review it properly.
                                </div>
                            </div>
                        </aside>
                    </div>
                </div>
            </main>
        </>
    );
}

export default CreateComplaint;