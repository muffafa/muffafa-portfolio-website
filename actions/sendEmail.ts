"use server";

import React from "react";
import { Resend } from "resend";
import { validateString, getErrorMessage } from "@/lib/utils";
import ContactFormEmail from "@/email/contact-form-email";
import { headers } from "next/headers";

const resend = new Resend(process.env.RESEND_API_KEY);

// Simple in-memory rate limiter
const rateLimitMap = new Map<string, number>();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute

export const sendEmail = async (formData: FormData) => {
  const senderEmail = formData.get("senderEmail");
  const message = formData.get("message");
  const token = formData.get("token");

  // simple server-side validation
  if (!validateString(senderEmail, 500)) {
    return {
      error: "Invalid sender email",
    };
  }
  if (!validateString(message, 5000)) {
    return {
      error: "Invalid message",
    };
  }

  // Rate limiting
  const ip = (await headers()).get("x-forwarded-for") || "unknown";
  const lastAttempt = rateLimitMap.get(ip);
  const now = Date.now();

  if (lastAttempt && now - lastAttempt < RATE_LIMIT_WINDOW) {
    return {
      error: "Please wait a minute before sending another message.",
    };
  }
  rateLimitMap.set(ip, now);

  if (!token) {
    return {
      error: "Missing CAPTCHA token",
    };
  }

  // Verify Turnstile token
  const formDataTurnstile = new FormData();
  formDataTurnstile.append("secret", process.env.TURNSTILE_SECRET_KEY || "");
  formDataTurnstile.append("response", token as string);

  const url = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
  const result = await fetch(url, {
    body: formDataTurnstile,
    method: "POST",
  });
  const outcome = await result.json();
  if (!outcome.success) {
    return {
      error: "Invalid CAPTCHA",
    };
  }

  try {
    // Resend v2+ reports API failures in `error` instead of throwing.
    const { data, error } = await resend.emails.send({
      from: "Contact Form <onboarding@resend.dev>",
      to: "mm.savar@gmail.com",
      subject: "Message from contact form",
      replyTo: senderEmail,
      react: React.createElement(ContactFormEmail, {
        message: message,
        senderEmail: senderEmail,
      }),
    });

    if (error) {
      return {
        error: getErrorMessage(error),
      };
    }

    return {
      data,
    };
  } catch (error: unknown) {
    return {
      error: getErrorMessage(error),
    };
  }
};
