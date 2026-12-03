# Componentes arquitectónicos

UniMarket define **ocho módulos** dentro del backend.

## Diagrama de componentes


![Diagrama de componentes](../../img/componentes_unimarket.png)

## Reglas del monolito modular
 
| # | Regla | Motivo |
|---|---|---|
| 1 | Todos los componentes se despliegan juntos en el contenedor API UniMarket | Es un monolito: un solo proceso y un solo despliegue |
| 2 | Un módulo usa a otro solo a través de su interfaz pública | Evita que un cambio interno en un módulo rompa a los demás |
| 3 | Un módulo no lee ni escribe las tablas de otro módulo | Mantiene la independencia de los datos de cada módulo |
| 4 | Cada sistema externo se integra en un único módulo | La integración queda en un solo lugar y es fácil de reemplazar |
| 5 | Cada módulo se organiza por dentro con Clean Architecture | Las reglas de negocio no dependen de la tecnología |
| 6 | Los módulos no forman dependencias circulares | Permite entender y probar cada módulo de forma aislada |
| 7 | Notificaciones reacciona a eventos y no es llamado directamente por los demás módulos | Evita que todos los módulos dependan del módulo de avisos |