<?php
// Mailing-list sign-up from the footer (see src/components/footer.jsx).
// Posted fields: email, lang ('nl' | 'en'), page.
// There's no list database: each sign-up is mailed to MAIL_TO, with
// Reply-To set to the subscriber. The subscriber then gets a short
// confirmation in their language.

require __DIR__ . '/_confirmation.php';

const MAIL_TO = 'mirco.buyls@gmail.com';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit;
}

$field = fn($name) => trim((string) ($_POST[$name] ?? ''));

$email = $field('email');
$isEnglish = $field('lang') === 'en';
$lang = $isEnglish ? 'English' : 'Dutch';
$page = $field('page');

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo 'Invalid email address';
    exit;
}

$oneLine = fn($v) => str_replace(["\r", "\n"], ' ', $v);
$sent = date('d-m-Y H:i');
$subject = $oneLine("[Mirco Photo] New mailing list subscriber: $email");

$body = "NEW MAILING LIST SUBSCRIBER\n"
      . "===========================\n\n"
      . str_pad('Email:', 12) . "$email\n"
      . str_pad('Language:', 12) . "$lang\n"
      . str_pad('Signed up:', 12) . "$sent\n"
      . ($page !== '' ? str_pad('From page:', 12) . "$page\n" : '')
      . "\nAdd this address to the mailing list.\n";

$host = preg_replace('/^www\./', '', $_SERVER['SERVER_NAME'] ?? 'localhost');
$headers = "From: Mirco Photo website <no-reply@$host>\r\n"
         . 'Reply-To: ' . $oneLine($email) . "\r\n"
         . "MIME-Version: 1.0\r\n"
         . "Content-Type: text/plain; charset=UTF-8";

if (mail(MAIL_TO, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers)) {
    // A failed confirmation doesn't fail the sign-up: it reached MAIL_TO.
    if ($isEnglish) {
        send_confirmation($email, 'You are subscribed', [
            'Hi,',
            'Thanks for subscribing to the Mirco Photo newsletter.',
            'Want to unsubscribe? Just reply to this email.',
            "Kind regards,\nMirco Buyls",
        ], MAIL_TO);
    } else {
        send_confirmation($email, 'Je bent ingeschreven', [
            'Hoi,',
            'Bedankt voor je inschrijving op de nieuwsbrief van Mirco Photo.',
            'Wil je je uitschrijven? Antwoord gewoon op deze e-mail.',
            "Met vriendelijke groeten,\nMirco Buyls",
        ], MAIL_TO);
    }

    echo 'Subscribed';
} else {
    http_response_code(500);
    echo 'Subscription failed';
}
