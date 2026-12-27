import { installNetworkGuard } from './network-guard';
import { App } from './ui/app';

// First, before any other code can run: no request to another origin.
installNetworkGuard();

const root = document.getElementById('app');
if (root) new App(root).start();
