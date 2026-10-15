<?php
// Shared helper for the confirmation emails that send_email.php and
// subscribe.php send to the visitor. Only defines a function, so requesting
// this file directly does nothing.
//
// The confirmation deliberately repeats none of the visitor's own text
// (apart from a shortened first name): otherwise the forms could be used to
// send arbitrary content to any address typed into them.

/**
 * Sends a short branded confirmation (HTML + plain text) to $to.
 * $paragraphs are plain strings; they are escaped here.
 */
function send_confirmation(string $to, string $subject, array $paragraphs, string $replyTo): bool
{
    $host = preg_replace('/^www\./', '', $_SERVER['SERVER_NAME'] ?? 'localhost');
    $h = fn($v) => htmlspecialchars($v, ENT_QUOTES, 'UTF-8');

    $text = implode("\n\n", $paragraphs) . "\n\n--\nMirco Photo\nhttps://$host\n";

    $body = '';
    foreach ($paragraphs as $p) {
        $body .= '<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#111;">' . nl2br($h($p)) . '</p>';
    }
    $html = '<!doctype html><html><body style="margin:0;padding:24px;background:#eaeaea;font-family:Arial,Helvetica,sans-serif;">'
          . '<div style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;">'
          . '<p style="margin:0 0 24px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#5a7bf0;">Mirco Photo</p>'
          . $body
          . '<p style="margin:28px 0 0;font-size:13px;color:#999;"><a href="https://' . $h($host) . '" style="color:#999;">' . $h($host) . '</a></p>'
          . '</div></body></html>';

    $boundary = 'b' . bin2hex(random_bytes(12));
    $mime = "--$boundary\r\n"
          . "Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
          . chunk_split(base64_encode($text)) . "\r\n"
          . "--$boundary\r\n"
          . "Content-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
          . chunk_split(base64_encode($html)) . "\r\n"
          . "--$boundary--";

    // Replies go to the site owner, not to the no-reply address.
    $headers = "From: Mirco Photo <no-reply@$host>\r\n"
             . "Reply-To: $replyTo\r\n"
             . "MIME-Version: 1.0\r\n"
             . "Content-Type: multipart/alternative; boundary=\"$boundary\"";

    return mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $mime, $headers);
}
