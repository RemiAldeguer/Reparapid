import React from 'react';

export class ErrorBoundary extends React.Component<{children:React.ReactNode},{error:string}> {state={error:''};static getDerivedStateFromError(error:Error){return{error:error.message};}render(){return this.state.error?<div className="recovery rp-backoffice"><h1>L’atelier a rencontré une erreur.</h1><p>Les données déjà confirmées restent sur le serveur. Rechargez la page pour réessayer.</p><button className="btn primary" onClick={()=>location.reload()}>Recharger l’atelier</button></div>:this.props.children;}}
