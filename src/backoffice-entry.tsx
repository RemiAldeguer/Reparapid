import React from 'react';
import {App} from './App';
import {AuthGate} from './auth';
import './backoffice-theme.css';
import './backoffice-components.css';

export default function BackofficeEntry(){return <AuthGate><App/></AuthGate>;}
