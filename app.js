document.addEventListener("DOMContentLoaded", () => {
    //traigo los elementos que voy a usar
    const montoOrigen = document.querySelector('#montoOrigen');
    const montoDestino = document.querySelector('#montoDestino');
    const monedaOrigen = document.querySelector('#monedaOrigen');
    const monedaDestino = document.querySelector('#monedaDestino');
    const btnConvertir = document.querySelector('#btnConvertir');

    //funcion cargarMonedas, async que hace un fetch desde la libreria frankerfurter(tiene las monedas)
    async function cargarMonedas() {
        try {
            const respuesta = await fetch('https://api.frankfurter.dev/v1/currencies'); //se trae la url a donde se tiene que buscar la info
            const monedas = await respuesta.json(); //guardo la respuesta hecha json

            monedas['ARS'] = 'Peso Argentino'; //le doy el nombre de peso argentino a esa moneda

            Object.keys(monedas).sort().forEach(codigo => { //por cada moneda digo que el texto va a mostrar el codigo 
                const texto = `${monedas[codigo]}`;
                monedaOrigen.add(new Option(texto, codigo));
                monedaDestino.add(new Option(texto, codigo));
            });

            //valores por defecto
            monedaOrigen.value = 'ARS'; 
            monedaDestino.value = 'USD';

            convertir(); //llamo a esa funcion
        } catch (error) { //por si hay error en el servidor o algo
            console.error('Error al cargar monedas:', error);
        }
    }

    //funcion convertir async que hace la conversion del monto origen al destino en tiempo real usando ajax
    async function convertir() {
        const monto = parseFloat(montoOrigen.value);
        const origen = monedaOrigen.value;
        const destino = monedaDestino.value;

        if (isNaN(monto) || monto <= 0) { //por si no es numerico el monto o está vacio
            montoDestino.value = '';
            return;
        }

        if (origen === destino) { //por si es la misma moneda de origen y destino
            montoDestino.value = formatearNumero(monto, destino); //llamo a esa funcion para darle el formato a los numeros
            return;
        }

        try {
            let tasa = 0;

            if (origen === 'ARS' || destino === 'ARS') { //si el destino u origen son pesos argentinos tengo que usar esa funcion para la conversion
                tasa = await obtenerTasaConARS(origen, destino);
            } else { //si el origen o destino es otra moneda
                const res = await fetch(`https://api.frankfurter.dev/v1/latest?base=${origen}&symbols=${destino}`);
                const datos = await res.json();
                tasa = datos.rates[destino]; //guardo el dato de esa moneda
            }

            const resultado = monto * tasa; //hago la cuenta de la conversion 
            montoDestino.value = formatearNumero(resultado, destino); //formateo el numero

        } catch (error) { //error 
            console.error('Error en la conversión:', error);
            montoDestino.value = 'Error';
        }
    }

    //funcion obtenerTasaConARS async que trae el monto del peso argentino que no está en frankerfurter porque trae monedas europeas solamente
    async function obtenerTasaConARS(origen, destino) {
        const resDolar = await fetch('https://dolarapi.com/v1/dolares/oficial');
        const datosDolar = await resDolar.json();
        const valorDolarEnPesos = datosDolar.venta;

        if (origen === 'USD' && destino === 'ARS') return valorDolarEnPesos;
        if (origen === 'ARS' && destino === 'USD') return 1 / valorDolarEnPesos;

        const otraMoneda = origen === 'ARS' ? destino : origen;
        const resFrank = await fetch(`https://api.frankfurter.dev/v1/latest?base=USD&symbols=${otraMoneda}`);
        const datosFrank = await resFrank.json();
        const otraMonedaPorDolar = datosFrank.rates[otraMoneda];

        return origen === 'ARS' //entoces retorno la conversion si el origen es moneda en pesos
            ? otraMonedaPorDolar / valorDolarEnPesos
            : valorDolarEnPesos / otraMonedaPorDolar;
    }

    //funcion que da el formato a los numeros
    function formatearNumero(cantidad, codigoMoneda) { 
        return new Intl.NumberFormat('es-AR', { //intl es una funcion que ajusta separadores de miles y decimales, porcentajes o símbolos de moneda
            style: 'currency',
            currency: codigoMoneda,
            maximumFractionDigits: 2
        }).format(cantidad);
    }

    montoOrigen.addEventListener('input', convertir); //escuchador que se activa cuando se escribe algo en el input de origen y llama a la funcion de conversion de moneda
    monedaOrigen.addEventListener('change', convertir); //escuchador que se activa cuando cambia el valor de la moneda de origen
    monedaDestino.addEventListener('change', convertir);//escuchador que se activa cuando cambia el valor de la moneda de destino
    

    //escuchador que se activa cuando se apreta el boton de cambio 
    btnConvertir.addEventListener("click", () => {
        [monedaOrigen.value, monedaDestino.value] = [monedaDestino.value, monedaOrigen.value];
        convertir();
    });

    cargarMonedas(); //se cargan las monedas usando frankerfurter y las demás funciones
});