<?php
declare(strict_types=1);
namespace Reparapid\Ovh;
require_once __DIR__.'/PublicAssets.php';

/** A projection of the published build, never of workshop or provider data. */
final class Marketing
{
    private static function fields(mixed $value,array $keys):array
    {
        if(!$value instanceof \stdClass)throw new \UnexpectedValueException();
        $fields=get_object_vars($value);$actual=array_keys($fields);sort($actual);sort($keys);
        if($actual!==$keys)throw new \UnexpectedValueException();return $fields;
    }
    public static function validate(mixed $raw,?string $expectedOrigin=null):array
    {
        $value=self::fields($raw,['version','scope','origin','content','resources','integrations','measurements']);
        $origin=$value['origin'];
        if(!in_array($value['version'],[1,1.0],true)||$value['scope']!=='public-site'||!is_string($origin)||$expectedOrigin!==null&&$origin!==$expectedOrigin)throw new \UnexpectedValueException();
        $url=parse_url($origin);
        if(!is_array($url)||!isset($url['host'])||($url['scheme']??'')!=='https'||isset($url['path'])||isset($url['query'])||isset($url['fragment'])||isset($url['user'])||isset($url['pass'])||preg_match('/[\x00-\x20\x7f%\\\\@<>"\x27&]/',$origin)||$origin!=='https://'.strtolower($url['host']).(isset($url['port'])&&$url['port']!==443?':'.$url['port']:''))throw new \UnexpectedValueException();
        $content=self::fields($value['content'],['indexablePages','guides','guideCatalogs','servicePages','discoveryLinks']);
        foreach($content as$key=>$count){if((!is_int($count)&&!is_float($count))||!is_finite((float)$count)||floor($count)!=(float)$count||$count<0||$count>1000000)throw new \UnexpectedValueException();$content[$key]=(int)$count;}
        if($content['indexablePages']!==1+$content['guides']+$content['guideCatalogs']+$content['servicePages']||$content['discoveryLinks']>$content['indexablePages'])throw new \UnexpectedValueException();
        $resources=self::fields($value['resources'],['sitemap','robots','llms']);
        foreach(['sitemap'=>'sitemap.xml','robots'=>'robots.txt','llms'=>'llms.txt']as$key=>$file)if($resources[$key]!==$origin.'/'.$file)throw new \UnexpectedValueException();
        $integrations=self::fields($value['integrations'],['ga4','clarity']);
        foreach(['ga4'=>['measurementId','/\AG-[A-Z0-9]{6,20}\z/'],'clarity'=>['projectId','/\A[a-z0-9]{6,24}\z/']]as$key=>[$id,$pattern]){
            $integration=self::fields($integrations[$key],['configured',$id]);
            if(!is_bool($integration['configured'])||!is_string($integration[$id])||($integration[$id]!==''&&preg_match($pattern,$integration[$id])!==1)||$integration['configured']!==($integration[$id]!==''))throw new \UnexpectedValueException();
            $integrations[$key]=$integration;
        }
        $measurements=self::fields($value['measurements'],['trafficAvailable','searchPerformanceAvailable']);
        if($measurements['trafficAvailable']!==false||$measurements['searchPerformanceAvailable']!==false)throw new \UnexpectedValueException();
        return [...$value,'version'=>1,'content'=>$content,'resources'=>$resources,'integrations'=>$integrations,'measurements'=>$measurements];
    }
    public static function published(array $config):array
    {
        try{
            $root=$config['publicPath']??'';if(!is_string($root)||!is_file($root.'/index.html')||filesize($root.'/index.html')>2*1024*1024)throw new \UnexpectedValueException();
            // Reuse the public serving boundary: manifest hash, MIME, canonical
            // path and symlink checks apply before parsing the fixed index file.
            $response=PublicAssets::response(new Request('GET','/',[],'','127.0.0.1'),$root,$config['assetManifest']??'',true);
            if($response->status!==200||($response->headers['Content-Type']??'')!=='text/html; charset=utf-8')throw new \UnexpectedValueException();
            preg_match_all('~<script\b[^>]*\bid=["\x27]reparapid-marketing-summary["\x27][^>]*>[\s\S]*?</script\s*>~i',$response->body,$scripts);
            if(count($scripts[0])!==1||preg_match('~\A<script id="reparapid-marketing-summary" type="application/json">([\s\S]*)</script>\z~',$scripts[0][0],$body)!==1||strlen($body[1])>64*1024)throw new \UnexpectedValueException();
            $expected=$config['origin'];$server=parse_url($expected);
            if(($config['production']??true)===false&&($server['scheme']??'')==='http'&&in_array($server['host']??'',['127.0.0.1','localhost','[::1]'],true))$expected=null;
            return self::validate(json_decode($body[1],false,16,JSON_THROW_ON_ERROR),$expected);
        }catch(\Throwable){throw new HttpError(503,'Le bilan du site publié est momentanément indisponible.');}
    }
}
