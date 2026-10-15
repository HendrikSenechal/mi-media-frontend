<?php
// Contact form handler (see src/components/contact-form.jsx).
// Always sent: firstName, surname, email, phone, message, page.
// Only when the visitor switched that section on:
//   company details: companyName, vatNumber, billingAddress
//   date & location: location, eventDays (JSON: [{ "start": "YYYY-MM-DDTHH:MM", "end": "..." }, ...])
//
// Sends one email with an HTML version (sections laid out as tables) and a
// plain-text fallback, Reply-To set to the visitor. Then sends the visitor a
// short confirmation in their language (lang: 'nl' | 'en').

require __DIR__ . '/_confirmation.php';

const MAIL_TO = 'mirco.buyls@gmail.com';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit;
}

$field = fn($name) => trim((string) ($_POST[$name] ?? ''));

$firstName = $field('firstName');
$surname = $field('surname');
$email = $field('email');
$phone = $field('phone');
$message = $field('message');
$page = $field('page');
$lang = $field('lang') === 'en' ? 'en' : 'nl';

$companyName = $field('companyName');
$vatNumber = $field('vatNumber');
$billingAddress = $field('billingAddress');

$location = $field('location');
$eventDays = json_decode($_POST['eventDays'] ?? '[]', true);
if (!is_array($eventDays)) {
    $eventDays = [];
}

if ($firstName === '' || $message === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo 'Missing or invalid fields';
    exit;
}

// Strip CR/LF from anything that ends up in a header (header injection).
$oneLine = fn($v) => str_replace(["\r", "\n"], ' ', $v);
$h = fn($v) => htmlspecialchars($v, ENT_QUOTES, 'UTF-8');

// "2026-10-03T14:30" -> "03-10-2026 14:30"
$formatDate = function ($value) {
    $date = DateTime::createFromFormat('Y-m-d\TH:i', (string) $value);
    return $date ? $date->format('d-m-Y H:i') : (string) $value;
};

$hasCompany = $companyName !== '' || $vatNumber !== '' || $billingAddress !== '';
$isBooking = $location !== '' || count($eventDays) > 0;
$type = $isBooking ? 'Shoot booking' : 'Question';
$name = trim("$firstName $surname");
$subject = $oneLine("[Mirco Photo] $type: $name" . ($companyName !== '' ? " ($companyName)" : ''));

// Each section is a title plus label => value rows; empty values are left out.
$sections = [
    'Contact' => [
        'Name' => $name,
        'Email' => $email,
        'Phone' => $phone,
    ],
];
if ($hasCompany) {
    $sections['Company details'] = [
        'Company' => $companyName,
        'VAT number' => $vatNumber,
        'Billing address' => $billingAddress,
    ];
}
if ($isBooking) {
    $rows = ['Location' => $location];
    foreach ($eventDays as $i => $day) {
        $rows['Day ' . ($i + 1)] = $formatDate($day['start'] ?? '') . '  to  ' . $formatDate($day['end'] ?? '');
    }
    $sections['Date & location'] = $rows;
}
$sent = date('d-m-Y H:i');
$sections['Details'] = [
    'Sent' => $sent,
    'From page' => $page,
];

// Plain-text version
$text = strtoupper($type) . "\n" . str_repeat('=', strlen($type)) . "\n\n";
foreach ($sections as $title => $rows) {
    if ($title === 'Details') {
        $text .= "MESSAGE\n-------\n$message\n\n";
    }
    $text .= strtoupper($title) . "\n" . str_repeat('-', strlen($title)) . "\n";
    foreach ($rows as $label => $value) {
        if ($value !== '') {
            $text .= str_pad("$label:", 18) . "$value\n";
        }
    }
    $text .= "\n";
}
$text .= "Reply to this email to answer $name directly.\n";

// HTML version (inline styles: most mail clients ignore <style>)
$sectionHtml = function ($title, $rows) use ($h) {
    $out = '<h2 style="margin:28px 0 8px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#5a7bf0;">' . $h($title) . '</h2>'
         . '<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">';
    foreach ($rows as $label => $value) {
        if ($value === '') {
            continue;
        }
        $out .= '<tr>'
              . '<td style="width:140px;padding:8px 0;border-bottom:1px solid #eee;color:#777;font-size:14px;vertical-align:top;">' . $h($label) . '</td>'
              . '<td style="padding:8px 0;border-bottom:1px solid #eee;color:#111;font-size:14px;">' . $h($value) . '</td>'
              . '</tr>';
    }
    return $out . '</table>';
};

$body = '';
foreach ($sections as $title => $rows) {
    if ($title === 'Details') {
        $body .= '<h2 style="margin:28px 0 8px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#5a7bf0;">Message</h2>'
               . '<div style="padding:16px;background:#f5f5f5;border-radius:8px;color:#111;font-size:15px;line-height:1.5;">' . nl2br($h($message)) . '</div>';
    }
    $body .= $sectionHtml($title, $rows);
}

$html = '<!doctype html><html><body style="margin:0;padding:24px;background:#eaeaea;font-family:Arial,Helvetica,sans-serif;">'
      . '<div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;">'
      . '<p style="margin:0;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#999;">Mirco Photo website</p>'
      . '<h1 style="margin:6px 0 0;font-size:24px;color:#111;">' . $h($type) . ' from ' . $h($name) . '</h1>'
      . $body
      . '<p style="margin:28px 0 0;font-size:13px;color:#999;">Reply to this email to answer ' . $h($name) . ' directly.</p>'
      . '</div></body></html>';

// multipart/alternative: clients show the HTML part, or the text one if they can't.
$boundary = 'b' . bin2hex(random_bytes(12));
$mime = "--$boundary\r\n"
      . "Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
      . chunk_split(base64_encode($text)) . "\r\n"
      . "--$boundary\r\n"
      . "Content-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
      . chunk_split(base64_encode($html)) . "\r\n"
      . "--$boundary--";

$host = preg_replace('/^www\./', '', $_SERVER['SERVER_NAME'] ?? 'localhost');

// Send from the site's own domain (a visitor's address as From is usually
// rejected or marked as spam); replying goes straight to the visitor.
$headers = "From: Mirco Photo website <no-reply@$host>\r\n"
         . 'Reply-To: ' . $oneLine("$name <$email>") . "\r\n"
         . "MIME-Version: 1.0\r\n"
         . "Content-Type: multipart/alternative; boundary=\"$boundary\"";

if (mail(MAIL_TO, '=?UTF-8?B?' . base64_encode($subject) . '?=', $mime, $headers)) {
    // Confirmation to the visitor, in the site language they used. A failure
    // here doesn't fail the request: the message itself did arrive.
    $greetName = mb_substr($firstName, 0, 40);
    if ($lang === 'en') {
        send_confirmation($email, 'We received your message', [
            "Hi $greetName,",
            $isBooking
                ? 'Thanks for your booking request. We received it and will get back to you.'
                : 'Thanks for your message. We received it and will get back to you.',
            'Anything to add? Just reply to this email.',
            "Kind regards,\nMirco Buyls",
        ], MAIL_TO);
    } else {
        send_confirmation($email, 'We hebben je bericht ontvangen', [
            "Hoi $greetName,",
            $isBooking
                ? 'Bedankt voor je aanvraag. We hebben ze goed ontvangen en nemen contact met je op.'
                : 'Bedankt voor je bericht. We hebben het goed ontvangen en nemen contact met je op.',
            'Wil je nog iets toevoegen? Antwoord gewoon op deze e-mail.',
            "Met vriendelijke groeten,\nMirco Buyls",
        ], MAIL_TO);
    }

    echo 'Message sent successfully';
} else {
    http_response_code(500);
    echo 'Message failed to send';
}
