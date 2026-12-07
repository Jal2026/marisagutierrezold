import {session} from 'wix-storage';
import wixLocation from 'wix-location';

$w.onReady(function () {
    $w("#button4").onClick(() => {
        const retorno = session.getItem("urlOrigen");
        if (retorno) {
            wixLocation.to(retorno);
        } else {
            // Plan B por si acaso
            wixLocation.to("/inicio"); 
        }
    });
});