<?php
declare(strict_types=1);
require __DIR__.'/../../ovh/php/src/Notifications.php';
use function Reparapid\Ovh\{notificationConfiguration, normalizeNotificationPreferences, validateNotificationPreferences, repairNotifications, renderRepairNotification, notificationPreview, deviceReminderNotifications};
$raw=stream_get_contents(STDIN);
$input=json_decode($raw,true,512,JSON_THROW_ON_ERROR);
try {
    $result=match($input['op']) {
        'configuration'=>notificationConfiguration($input['env'],$input['workshopId']??null),
        'normalize'=>normalizeNotificationPreferences($input['value']??null),
        'validate'=>validateNotificationPreferences(json_decode($raw,false,512,JSON_THROW_ON_ERROR)->value),
        'events'=>repairNotifications($input['before'],$input['after'],$input['options']),
        'render'=>renderRepairNotification($input['payload']),
        'preview'=>notificationPreview($input['query']),
        'reminders'=>deviceReminderNotifications($input['store'],$input['options']),
        default=>throw new RuntimeException('Unknown test operation'),
    };
    echo json_encode(['ok'=>true,'result'=>$result],JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
} catch(Throwable $error) {echo json_encode(['ok'=>false,'error'=>$error->getMessage()],JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);}
