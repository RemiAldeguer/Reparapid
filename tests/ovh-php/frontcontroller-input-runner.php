<?php
declare(strict_types=1);

// Only this isolated CLI process replaces the input stream. Production files do not.
$fixture=json_decode(file_get_contents($argv[1]),true,flags:JSON_THROW_ON_ERROR);
$GLOBALS['fixtureHeaders']=$fixture['headers'];$GLOBALS['fixtureInputRead']=false;
function getallheaders():array{return $GLOBALS['fixtureHeaders'];}
final class InputProbe {
    public $context;
    private int $position=0;
    public function stream_open(string $path,string $mode,int $options,?string &$openedPath):bool{$GLOBALS['fixtureInputRead']=true;return $path==='php://input';}
    public function stream_read(int $count):string{$value=substr($GLOBALS['fixtureBody'],$this->position,$count);$this->position+=strlen($value);return $value;}
    public function stream_eof():bool{return $this->position>=strlen($GLOBALS['fixtureBody']);}
    public function stream_stat():array{return [];}
}
$GLOBALS['fixtureBody']=$fixture['body']??'{}';
$_SERVER['REQUEST_METHOD']=$fixture['method']??'POST';$_SERVER['REQUEST_URI']=$fixture['target'];$_SERVER['REMOTE_ADDR']='127.0.0.1';$_SERVER['HTTPS']=$fixture['https']??'on';
if(array_key_exists('serverHost',$fixture))$_SERVER['HTTP_HOST']=$fixture['serverHost'];else unset($_SERVER['HTTP_HOST']);
stream_wrapper_unregister('php');stream_wrapper_register('php',InputProbe::class);
ob_start();require $argv[2];$body=ob_get_clean();
stream_wrapper_restore('php');
echo json_encode(['status'=>http_response_code(),'inputOpened'=>$GLOBALS['fixtureInputRead'],'body'=>$body],JSON_THROW_ON_ERROR);
