import {CatalogView} from './CatalogView';
import {viewDestination} from './NavigationBridge';
import type {Destination} from '../../app/navigation.js';
export function CatalogBridge({mode,go}:{mode:'inicio'|'productos'|'servicios'|'tutorias';go(d:Destination):void}){return <CatalogView key={mode} mode={mode} onNavigate={view=>go(viewDestination(view))} onSelectListing={listing=>go(listing.type==='producto'?{page:'product',id:listing.id}:{page:'offer',id:listing.id})}/>;}
