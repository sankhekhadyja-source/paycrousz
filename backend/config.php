<?php

function paytechConfig(string $name): string
{
    $environmentValue = getenv($name);
    if ($environmentValue !== false && $environmentValue !== '') {
        return $environmentValue;
    }

    static $localConfig = null;
    if ($localConfig === null) {
        $localConfig = [];
        $envFile = __DIR__ . DIRECTORY_SEPARATOR . '.env';

        if (is_file($envFile) && is_readable($envFile)) {
            $lines = file($envFile, FILE_IGNORE_NEW_LINES);
            if ($lines === false) {
                return '';
            }

            $allowedNames = [
                'PAYTECH_API_KEY',
                'PAYTECH_API_SECRET',
                'PAYTECH_ENV',
                'PAYTECH_PUBLIC_URL'
            ];

            foreach ($lines as $line) {
                $line = trim($line);
                if ($line === '' || $line[0] === '#' || str_starts_with($line, 'export ')) {
                    if (str_starts_with($line, 'export ')) {
                        $line = substr($line, 7);
                    } else {
                        continue;
                    }
                }

                $separator = strpos($line, '=');
                if ($separator === false) {
                    continue;
                }

                $key = trim(substr($line, 0, $separator));
                if (!in_array($key, $allowedNames, true)) {
                    continue;
                }

                $value = trim(substr($line, $separator + 1));
                $length = strlen($value);
                if ($length >= 2 &&
                    (($value[0] === '"' && $value[$length - 1] === '"') ||
                     ($value[0] === "'" && $value[$length - 1] === "'"))) {
                    $value = substr($value, 1, -1);
                } else {
                    $comment = strpos($value, '#');
                    if ($comment !== false) {
                        $value = rtrim(substr($value, 0, $comment));
                    }
                }

                $localConfig[$key] = $value;
            }
        }
    }

    return $localConfig[$name] ?? '';
}
