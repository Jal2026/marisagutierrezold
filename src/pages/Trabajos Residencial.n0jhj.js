import {session} from 'wix-storage';
import wixLocation from 'wix-location';

$w.onReady(function () {
    // Esto guarda la dirección de esta página en la "mochila" del usuario
    session.setItem("urlOrigen", wixLocation.url);
});