import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { addIcons } from 'ionicons';
import { 
  homeOutline, 
  cubeOutline, 
  layersOutline, 
  personOutline, 
  logOutOutline,
  storefrontOutline,
  receiptOutline,
  peopleOutline 
} from 'ionicons/icons';

@Component({
  selector: 'app-tabs',
  templateUrl: './tabs.component.html',
  styleUrls: ['./tabs.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule]
})
export class TabsComponent implements OnInit {
  isAdmin = false;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    addIcons({ 
      homeOutline, 
      cubeOutline, 
      layersOutline, 
      personOutline, 
      logOutOutline,
      storefrontOutline,
      receiptOutline,
      peopleOutline 
    });
  }

  ngOnInit() {
    this.isAdmin = this.authService.isAdmin();
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}